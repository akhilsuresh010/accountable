import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import DataTable, { type Column } from './DataTable';

interface Row {
  id: number;
  name: string;
  org: string | null;
  email: string | null;
  value: number;
}

const rows: Row[] = [
  {
    id: 1,
    name: 'Priya Shah',
    org: 'Brightline Logistics',
    email: 'priya@brightline.example.com',
    value: 300,
  },
  { id: 2, name: 'dan Okafor', org: 'Copperfield Haulage', email: null, value: 100 },
  { id: 3, name: 'Grace Liu', org: null, email: 'grace@northgate.example.com', value: 200 },
];
const columns: Column<Row>[] = [
  { id: 'name', header: 'Name', value: (r) => r.name },
  { id: 'org', header: 'Organization', value: (r) => r.org },
  { id: 'email', header: 'Email', value: (r) => r.email },
  {
    id: 'value',
    header: 'Value',
    value: (r) => r.value,
    searchText: (r) => `$${r.value} ${r.value === 100 ? 'Late' : ''}`,
    numeric: true,
    cell: (r) => `$${r.value}`,
  },
];

function setup(data = rows) {
  const handlers = { onOpen: vi.fn(), onEdit: vi.fn(), onDelete: vi.fn(), onAdd: vi.fn() };
  render(
    <DataTable
      rows={data}
      columns={columns}
      rowKey={(r) => r.id}
      rowName={(r) => r.name}
      noun="contact"
      addLabel="Add contact"
      emptyText="No contacts yet. Add the first one."
      {...handlers}
    />,
  );
  return handlers;
}

const names = () =>
  screen
    .getAllByRole('row')
    .slice(1)
    .map((r) => within(r).getAllByRole('cell')[0]!.textContent);

describe('DataTable (R-TBL-1, R-TBL-2, R-TBL-4, R-TBL-6)', () => {
  it('search ignores case and matches any visible text column', async () => {
    setup();
    const box = screen.getByRole('searchbox', { name: 'Search contacts' });
    await userEvent.type(box, 'COPPER');
    expect(names()).toEqual(['dan Okafor']);
    await userEvent.clear(box);
    await userEvent.type(box, 'northgate.example');
    expect(names()).toEqual(['Grace Liu']);
    await userEvent.clear(box);
    await userEvent.type(box, 'liu');
    expect(names()).toEqual(['Grace Liu']);
    await userEvent.clear(box);
    await userEvent.type(box, 'late');
    expect(names()).toEqual(['dan Okafor']);
  });

  it('a heading click sorts, and a second click reverses', async () => {
    setup();
    const heading = screen.getByRole('columnheader', { name: /Name/ });
    await userEvent.click(within(heading).getByRole('button'));
    expect(names()).toEqual(['dan Okafor', 'Grace Liu', 'Priya Shah']);
    expect(heading).toHaveAttribute('aria-sort', 'ascending');
    await userEvent.click(within(heading).getByRole('button'));
    expect(names()).toEqual(['Priya Shah', 'Grace Liu', 'dan Okafor']);
    expect(heading).toHaveAttribute('aria-sort', 'descending');
    const value = screen.getByRole('columnheader', { name: /Value/ });
    await userEvent.click(within(value).getByRole('button'));
    expect(names()).toEqual(['dan Okafor', 'Grace Liu', 'Priya Shah']);
  });

  it('says when the table is empty and offers Add', async () => {
    const h = setup([]);
    expect(screen.getByText('No contacts yet. Add the first one.')).toBeInTheDocument();
    await userEvent.click(screen.getAllByRole('button', { name: 'Add contact' })[0]!);
    expect(h.onAdd).toHaveBeenCalled();
  });

  it('says when the search finds nothing and offers Add', async () => {
    setup();
    await userEvent.type(screen.getByRole('searchbox'), 'zzz');
    expect(screen.getByText('No contacts match “zzz”.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add contact' })).toBeInTheDocument();
  });

  it('row actions edit and delete; clicking elsewhere opens the record', async () => {
    const h = setup();
    await userEvent.click(screen.getByRole('button', { name: 'Edit Grace Liu' }));
    expect(h.onEdit).toHaveBeenCalledWith(rows[2]);
    expect(h.onOpen).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Delete Grace Liu' }));
    expect(h.onDelete).toHaveBeenCalledWith(rows[2]);
    await userEvent.click(screen.getByText('Priya Shah'));
    expect(h.onOpen).toHaveBeenCalledWith(rows[0]);
  });

  it('a row opens with the keyboard', async () => {
    const h = setup();
    const row = screen.getByText('Grace Liu').closest('tr')!;
    row.focus();
    await userEvent.keyboard('{Enter}');
    expect(h.onOpen).toHaveBeenCalledWith(rows[2]);
  });
});
