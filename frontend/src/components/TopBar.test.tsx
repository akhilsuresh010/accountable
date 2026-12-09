import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as authModule from '../auth/auth';
import { ThemeProvider } from '../theme/theme';
import TopBar from './TopBar';

function renderTopBar(initialEntries = ['/pipeline']) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <ThemeProvider>
        <MemoryRouter initialEntries={initialEntries}>
          <TopBar />
        </MemoryRouter>
      </ThemeProvider>
    </QueryClientProvider>,
  );
}

describe('TopBar', () => {
  beforeEach(() => {
    localStorage.clear();
    delete document.documentElement.dataset.theme;
    vi.spyOn(authModule, 'useAuth').mockReturnValue({
      user: { id: 'u1', email: 'alex@example.com', name: 'Alex Rivera', initials: 'AR' },
      loading: false,
      configError: null,
      testMode: true,
      signIn: vi.fn(),
      signOut: vi.fn(),
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('shows the five sections, global search box, and user menu trigger', () => {
    renderTopBar(['/pipeline']);
    const names = screen.getAllByRole('link').map((a) => a.textContent);
    expect(names).toEqual([
      'Accountable',
      'Dashboard',
      'Pipeline',
      'Deals',
      'Contacts',
      'Organizations',
    ]);
    expect(screen.getByRole('link', { name: 'Pipeline' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Dashboard' })).not.toHaveAttribute('aria-current');
    expect(screen.getByRole('combobox', { name: 'Global search' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Account menu for Alex Rivera' })).toHaveTextContent(
      'AR',
    );
  });
});
