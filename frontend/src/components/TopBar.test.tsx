import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import TopBar from './TopBar';

describe('TopBar', () => {
  it('shows the five sections, with the current one marked', () => {
    render(
      <MemoryRouter initialEntries={['/pipeline']}>
        <TopBar />
      </MemoryRouter>,
    );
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
});
