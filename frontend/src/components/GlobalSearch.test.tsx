import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import GlobalSearch from './GlobalSearch';

function LocationProbe() {
  const loc = useLocation();
  return <div data-testid="location">{loc.pathname}</div>;
}

function renderSearch(initialEntries = ['/']) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter initialEntries={initialEntries}>
        <GlobalSearch />
        <Routes>
          <Route path="*" element={<LocationProbe />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('GlobalSearch (R-SEARCH-1 to R-SEARCH-3)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders grouped Organizations, Contacts, and Deals results and navigates on click', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          organizations: [{ id: 1, name: 'Brightline Logistics' }],
          contacts: [{ id: 10, name: 'Priya Bright' }],
          deals: [{ id: 20, name: 'Bright Pilot' }],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    renderSearch();
    const input = screen.getByRole('combobox', { name: 'Global search' });
    await userEvent.type(input, 'bright');

    expect(await screen.findByRole('option', { name: 'Brightline Logistics' })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Organizations' })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Contacts' })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Deals' })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('option', { name: 'Priya Bright' }));
    await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent('/contacts/10'));
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('shows "No matches", supports ArrowUp/ArrowDown/Enter selection, and Escape dismissal', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes('q=none')) {
        return new Response(JSON.stringify({ organizations: [], contacts: [], deals: [] }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response(
        JSON.stringify({
          organizations: [{ id: 2, name: 'Acme Corp' }],
          contacts: [],
          deals: [{ id: 30, name: 'Acme Deal' }],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    });

    renderSearch();
    const input = screen.getByRole('combobox', { name: 'Global search' });

    await userEvent.type(input, 'none');
    expect(await screen.findByText('No matches')).toBeInTheDocument();

    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();

    await userEvent.clear(input);
    await userEvent.type(input, 'acme');
    expect(await screen.findByRole('option', { name: 'Acme Deal' })).toBeInTheDocument();

    await userEvent.keyboard('{ArrowDown}{ArrowDown}{Enter}');
    await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent('/deals/30'));
  });
});
