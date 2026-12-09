import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mockSignInWithPassword = vi.fn();
const mockSupabaseSignOut = vi.fn();
const mockGetSession = vi.fn();
const mockOnAuthStateChange = vi.fn();

vi.mock('@supabase/supabase-js', () => ({
  createClient: vi.fn(() => ({
    auth: {
      getSession: mockGetSession,
      onAuthStateChange: mockOnAuthStateChange,
      signInWithPassword: mockSignInWithPassword,
      signOut: mockSupabaseSignOut,
    },
  })),
}));

import { get } from '../api/client';
import {
  AuthProvider,
  TEST_SESSION_STORAGE_KEY,
  deriveDisplayName,
  deriveInitials,
  useAuth,
} from './auth';

function Harness({ password = 'test-password' }: { password?: string }) {
  const { user, loading, testMode, configError, signIn, signOut } = useAuth();
  if (loading) return <div>Loading auth</div>;
  if (configError) return <div role="alert">{configError}</div>;
  if (!user) {
    return (
      <div>
        <div>Signed out (testMode={String(testMode)})</div>
        <button
          type="button"
          onClick={() => void signIn('alex@example.com', password).catch(() => {})}
        >
          Sign in test
        </button>
      </div>
    );
  }
  return (
    <div>
      <div data-testid="user-name">{user.name}</div>
      <div data-testid="user-initials">{user.initials}</div>
      <div data-testid="user-email">{user.email}</div>
      <button type="button" onClick={() => void signOut()}>
        Sign out
      </button>
    </div>
  );
}

function renderAuth(password = 'test-password') {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <AuthProvider>
        <Harness password={password} />
      </AuthProvider>
    </QueryClientProvider>,
  );
}

describe('auth helpers and AuthProvider', () => {
  beforeEach(() => {
    localStorage.clear();
    mockSignInWithPassword.mockReset();
    mockSupabaseSignOut.mockReset().mockResolvedValue({ error: null });
    mockGetSession.mockReset();
    mockOnAuthStateChange.mockReset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('derives display names and initials from full name or email', () => {
    expect(deriveDisplayName('alex@example.com', 'Alex Rivera')).toBe('Alex Rivera');
    expect(deriveDisplayName('alex@example.com', '  ')).toBe('alex');
    expect(deriveDisplayName('alex@example.com')).toBe('alex');
    expect(deriveDisplayName('@example.com')).toBe('@example.com');
    expect(deriveDisplayName('')).toBe('Team member');
    expect(deriveInitials('Alex Rivera')).toBe('AR');
    expect(deriveInitials('alex')).toBe('AL');
    expect(deriveInitials('')).toBe('?');
  });

  it('loads /api/auth/config, signs in and out in test mode, and clears session on 401', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      if (url === '/api/auth/config') {
        return new Response(
          JSON.stringify({ supabase_url: '', supabase_publishable_key: '', test_mode: true }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      if (url === '/api/test/login') {
        const body = JSON.parse(String(init?.body)) as { password: string };
        if (body.password !== 'test-password') {
          return new Response(JSON.stringify({ detail: 'Invalid' }), { status: 401 });
        }
        return new Response(
          JSON.stringify({
            access_token: 'test-jwt-1',
            user: { id: 'u1', email: 'alex@example.com', full_name: 'Alex Rivera' },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      if (url === '/api/meta') {
        return new Response(JSON.stringify({ detail: 'Expired' }), { status: 401 });
      }
      return new Response(null, { status: 404 });
    });

    renderAuth();
    expect(await screen.findByText('Signed out (testMode=true)')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Sign in test' }));
    expect(await screen.findByTestId('user-name')).toHaveTextContent('Alex Rivera');
    expect(screen.getByTestId('user-initials')).toHaveTextContent('AR');
    expect(localStorage.getItem(TEST_SESSION_STORAGE_KEY)).toContain('test-jwt-1');

    // A 401 API response triggers the unauthorized handler and clears the session.
    await act(async () => {
      await expect(get('/meta')).rejects.toMatchObject({ status: 401 });
    });
    await waitFor(() => expect(screen.getByText('Signed out (testMode=true)')).toBeInTheDocument());
    expect(localStorage.getItem(TEST_SESSION_STORAGE_KEY)).toBeNull();
  });

  it('restores saved test session on mount and signs out cleanly', async () => {
    localStorage.setItem(
      TEST_SESSION_STORAGE_KEY,
      JSON.stringify({
        access_token: 'saved-token',
        user: { id: 'u2', email: 'priya@example.com', full_name: null },
      }),
    );
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({ supabase_url: '', supabase_publishable_key: '', test_mode: true }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    renderAuth();
    expect(await screen.findByTestId('user-name')).toHaveTextContent('priya');
    expect(screen.getByTestId('user-initials')).toHaveTextContent('PR');

    await userEvent.click(screen.getByRole('button', { name: 'Sign out' }));
    expect(await screen.findByText('Signed out (testMode=true)')).toBeInTheDocument();
  });

  it('handles Supabase mode sign-in, auth state listener, and sign-out', async () => {
    let authListener: ((event: string, session: unknown) => void) | null = null;
    const unsubscribe = vi.fn();
    mockGetSession.mockResolvedValue({ data: { session: null } });
    mockOnAuthStateChange.mockImplementation((cb) => {
      authListener = cb;
      return { data: { subscription: { unsubscribe } } };
    });
    mockSignInWithPassword
      .mockResolvedValueOnce({ data: { session: null }, error: new Error('Invalid') })
      .mockResolvedValueOnce({
        data: {
          session: {
            access_token: 'supa-tok',
            user: {
              id: 'supa-1',
              email: 'alex@example.com',
              user_metadata: { full_name: 'Alex Rivera' },
            },
          },
        },
        error: null,
      });

    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          supabase_url: 'https://demo.supabase.co',
          supabase_publishable_key: 'sb_publishable_demo',
          test_mode: false,
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    const { unmount } = renderAuth();
    expect(await screen.findByText('Signed out (testMode=false)')).toBeInTheDocument();

    // Failed login keeps signed-out state
    await userEvent.click(screen.getByRole('button', { name: 'Sign in test' }));
    expect(screen.getByText('Signed out (testMode=false)')).toBeInTheDocument();

    // Valid login succeeds
    await userEvent.click(screen.getByRole('button', { name: 'Sign in test' }));
    expect(await screen.findByTestId('user-name')).toHaveTextContent('Alex Rivera');

    // Auth state listener updates session
    act(() => {
      authListener?.('TOKEN_REFRESHED', {
        access_token: 'supa-tok-2',
        user: { id: 'supa-1', email: 'alex@example.com', user_metadata: {} },
      });
    });
    expect(await screen.findByTestId('user-name')).toHaveTextContent('alex');

    // Sign out delegates to Supabase client
    await userEvent.click(screen.getByRole('button', { name: 'Sign out' }));
    expect(mockSupabaseSignOut).toHaveBeenCalledTimes(1);
    expect(await screen.findByText('Signed out (testMode=false)')).toBeInTheDocument();

    unmount();
    expect(unsubscribe).toHaveBeenCalledTimes(1);
  });

  it('reports config errors when /api/auth/config fails or lacks Supabase keys', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({ supabase_url: '', supabase_publishable_key: '', test_mode: false }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    const { unmount } = renderAuth();
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Supabase settings are missing. Check .env and restart the app.',
    );
    unmount();

    vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new Error('offline'));
    renderAuth();
    expect(await screen.findByRole('alert')).toHaveTextContent(
      "Couldn't reach the app. Check it's running, then try again.",
    );
  });
});
