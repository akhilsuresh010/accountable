import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as authModule from '../auth/auth';
import SignIn from './SignIn';

describe('SignIn page', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('validates required email and password without calling signIn', async () => {
    const signIn = vi.fn().mockResolvedValue(undefined);
    vi.spyOn(authModule, 'useAuth').mockReturnValue({
      user: null,
      loading: false,
      configError: null,
      testMode: true,
      signIn,
      signOut: vi.fn(),
    });

    render(<SignIn />);
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Invalid email or password.');
    expect(signIn).not.toHaveBeenCalled();
  });

  it('submits credentials and displays inline error on failure', async () => {
    const signIn = vi
      .fn()
      .mockRejectedValueOnce(new Error('Invalid email or password.'))
      .mockResolvedValueOnce(undefined);
    vi.spyOn(authModule, 'useAuth').mockReturnValue({
      user: null,
      loading: false,
      configError: null,
      testMode: true,
      signIn,
      signOut: vi.fn(),
    });

    render(<SignIn />);
    await userEvent.type(screen.getByLabelText('Email'), 'alex@example.com');
    await userEvent.type(screen.getByLabelText('Password'), 'wrong');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password.');
    expect(signIn).toHaveBeenCalledWith('alex@example.com', 'wrong');

    await userEvent.clear(screen.getByLabelText('Password'));
    await userEvent.type(screen.getByLabelText('Password'), 'test-password');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    await waitFor(() => expect(signIn).toHaveBeenCalledWith('alex@example.com', 'test-password'));
  });
});
