import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as authModule from '../auth/auth';
import { THEME_STORAGE_KEY, ThemeProvider } from '../theme/theme';
import UserMenu from './UserMenu';

describe('UserMenu (R-AUTH-6, R-Q-7)', () => {
  beforeEach(() => {
    localStorage.clear();
    delete document.documentElement.dataset.theme;
  });

  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('renders initials trigger, switches Light/Dark/System themes, and triggers signOut', async () => {
    const signOut = vi.fn().mockResolvedValue(undefined);
    vi.spyOn(authModule, 'useAuth').mockReturnValue({
      user: { id: 'u1', email: 'alex@example.com', name: 'Alex Rivera', initials: 'AR' },
      loading: false,
      configError: null,
      testMode: true,
      signIn: vi.fn(),
      signOut,
    });

    const user = userEvent.setup();
    render(
      <ThemeProvider>
        <UserMenu />
      </ThemeProvider>,
    );

    const trigger = screen.getByRole('button', { name: 'Account menu for Alex Rivera' });
    expect(trigger).toHaveTextContent('AR');

    await user.click(trigger);
    expect(screen.getByText('Alex Rivera')).toBeInTheDocument();
    expect(screen.getByText('alex@example.com')).toBeInTheDocument();

    await user.click(screen.getByRole('menuitemradio', { name: 'Dark' }));
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');

    await user.click(screen.getByRole('menuitemradio', { name: 'System' }));
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('system');

    await user.click(screen.getByRole('menuitemradio', { name: 'Light' }));
    expect(document.documentElement.dataset.theme).toBeUndefined();
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('light');

    await user.click(screen.getByRole('menuitem', { name: 'Sign out' }));
    expect(signOut).toHaveBeenCalledTimes(1);
  });

  it('renders nothing when signed out', () => {
    vi.spyOn(authModule, 'useAuth').mockReturnValue({
      user: null,
      loading: false,
      configError: null,
      testMode: true,
      signIn: vi.fn(),
      signOut: vi.fn(),
    });

    const { container } = render(
      <ThemeProvider>
        <UserMenu />
      </ThemeProvider>,
    );
    expect(container).toBeEmptyDOMElement();
  });
});
