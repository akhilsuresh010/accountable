import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { THEME_STORAGE_KEY, ThemeProvider } from '../theme/theme';
import TopBar from './TopBar';

function renderTopBar(initialEntries = ['/pipeline']) {
  return render(
    <ThemeProvider>
      <MemoryRouter initialEntries={initialEntries}>
        <TopBar />
      </MemoryRouter>
    </ThemeProvider>,
  );
}

describe('TopBar', () => {
  beforeEach(() => {
    localStorage.clear();
    delete document.documentElement.dataset.theme;
  });

  it('shows the five sections, with the current one marked', () => {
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
  });

  it('renders the theme toggle button with accessible label and persists across remounts', async () => {
    const user = userEvent.setup();
    const { unmount } = renderTopBar(['/']);

    const toggle = screen.getByRole('button', { name: 'Switch to dark mode' });
    expect(document.documentElement.dataset.theme).toBeUndefined();

    await user.click(toggle);
    expect(screen.getByRole('button', { name: 'Switch to light mode' })).toBeInTheDocument();
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');

    unmount();
    renderTopBar(['/']);
    expect(screen.getByRole('button', { name: 'Switch to light mode' })).toBeInTheDocument();
    expect(document.documentElement.dataset.theme).toBe('dark');
  });
});
