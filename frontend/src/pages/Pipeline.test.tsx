import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import type { DndContextProps, DragEndEvent, DragOverEvent, DragStartEvent } from '@dnd-kit/core';
import { DndContext, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { MemoryRouter, Route, Routes, useParams } from 'react-router';
import type { Deal, Meta } from '../api/types';
import { ToastProvider } from '../components/Toast';
import Pipeline from './Pipeline';
import ClosedDealsPanel from './pipeline/ClosedDealsPanel';
import DealCard from './pipeline/DealCard';
import FoldedColumn from './pipeline/FoldedColumn';
import PipelineColumn from './pipeline/PipelineColumn';

let latestDndProps: DndContextProps | null = null;
let mockedOverId: string | null = null;

vi.mock('@dnd-kit/core', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@dnd-kit/core')>();
  return {
    ...actual,
    DndContext: (props: DndContextProps) => {
      latestDndProps = props;
      return <actual.DndContext {...props} />;
    },
    DragOverlay: ({ children }: { children?: ReactNode }) => (
      <div data-testid="drag-overlay">{children}</div>
    ),
    useDroppable: (args: Parameters<typeof actual.useDroppable>[0]) => {
      const res = actual.useDroppable(args);
      return mockedOverId === String(args.id) ? { ...res, isOver: true } : res;
    },
  };
});

const META: Meta = {
  stages: [
    { key: 'new', name: 'New', probability: 10, open: true },
    { key: 'qualified', name: 'Qualified', probability: 25, open: true },
    { key: 'proposal', name: 'Proposal', probability: 50, open: true },
    { key: 'negotiation', name: 'Negotiation', probability: 75, open: true },
    { key: 'won', name: 'Won', probability: 100, open: false },
    { key: 'lost', name: 'Lost', probability: 0, open: false },
  ],
  statuses: [
    { key: 'lead', name: 'Lead' },
    { key: 'qualified', name: 'Qualified' },
    { key: 'customer', name: 'Customer' },
  ],
  activity_types: [
    { key: 'note', name: 'Note' },
    { key: 'call', name: 'Call' },
    { key: 'email', name: 'Email' },
  ],
  today: '2026-12-02',
};

function makeDeal(overrides: Partial<Deal> = {}): Deal {
  return {
    id: 1,
    name: 'Cloud Migration',
    organization_id: 1,
    organization_name: 'Northwind Traders',
    main_contact_id: 1,
    main_contact_name: 'Priya Shah',
    stage: 'new',
    value_cents: 100_000,
    probability: 10,
    close_date: '2026-12-20',
    position: 1,
    expected_value_cents: 10_000,
    is_late: false,
    created_by_name: 'Sample data',
    updated_by_name: 'Sample data',
    ...overrides,
  };
}

const SAMPLE_DEALS: Deal[] = [
  makeDeal({
    id: 1,
    name: 'Cloud Migration',
    organization_name: 'Northwind Traders',
    main_contact_name: 'Priya Shah',
    stage: 'new',
    value_cents: 100_000,
    probability: 10,
    expected_value_cents: 10_000,
    position: 1,
  }),
  makeDeal({
    id: 2,
    name: 'Security Audit',
    organization_name: 'Contoso',
    main_contact_name: 'Alex Rivera',
    stage: 'new',
    value_cents: 200_000,
    probability: 10,
    expected_value_cents: 20_000,
    position: 2,
  }),
  makeDeal({
    id: 3,
    name: 'ERP Rollout',
    organization_name: 'Brightline',
    main_contact_name: 'Dan Okafor',
    stage: 'qualified',
    value_cents: 400_000,
    probability: 25,
    expected_value_cents: 100_000,
    position: 1,
  }),
  makeDeal({
    id: 4,
    name: 'Sensor Fleet',
    organization_name: 'Fabrikam',
    main_contact_name: null,
    main_contact_id: null,
    stage: 'proposal',
    value_cents: 300_000,
    probability: 50,
    expected_value_cents: 150_000,
    position: 1,
    is_late: true,
    close_date: '2026-11-15',
  }),
  makeDeal({
    id: 5,
    name: 'Renewal Contract',
    organization_name: 'Globex',
    main_contact_name: 'Sam Lee',
    stage: 'negotiation',
    value_cents: 200_000,
    probability: 75,
    expected_value_cents: 150_000,
    position: 1,
  }),
  makeDeal({
    id: 6,
    name: 'Annual License',
    organization_name: 'Acme Corp',
    main_contact_name: 'Maya Lin',
    stage: 'won',
    value_cents: 500_000,
    probability: 100,
    expected_value_cents: 500_000,
    close_date: '2026-11-28',
    position: 1,
  }),
  makeDeal({
    id: 7,
    name: 'Legacy Upgrade',
    organization_name: null,
    organization_id: null,
    main_contact_name: null,
    main_contact_id: null,
    stage: 'lost',
    value_cents: 150_000,
    probability: 0,
    expected_value_cents: 0,
    close_date: null,
    position: 1,
  }),
];

function DealDetailStub() {
  const { id } = useParams();
  return <div data-testid="deal-detail-route">Deal detail {id}</div>;
}

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function mockFetch(
  options: {
    deals?: Deal[];
    moveHandler?: (
      id: number,
      body: { stage: string; before_id: number | null; after_id: number | null },
    ) => Promise<Response>;
  } = {},
) {
  let deals = options.deals ?? SAMPLE_DEALS;
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const url = String(input);
    const method = init?.method ?? 'GET';

    if (url === '/api/deals' && method === 'GET') return jsonResponse(deals);
    if (url === '/api/meta' && method === 'GET') return jsonResponse(META);
    if (url === '/api/organizations' && method === 'GET') return jsonResponse([]);
    if (url === '/api/contacts' && method === 'GET') return jsonResponse([]);

    const moveMatch = url.match(/^\/api\/deals\/(\d+)\/move$/);
    if (moveMatch && method === 'POST') {
      const id = Number(moveMatch[1]);
      const body = JSON.parse(String(init?.body));
      if (options.moveHandler) {
        return options.moveHandler(id, body);
      }
      const existing = deals.find((d) => d.id === id)!;
      const updated: Deal = { ...existing, stage: body.stage };
      deals = deals.map((d) => (d.id === id ? updated : d));
      return jsonResponse(updated);
    }

    return jsonResponse({ message: 'Not found' }, 404);
  });
}

function renderPipeline(deals: Deal[] = SAMPLE_DEALS) {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  qc.setQueryData(['meta'], META);
  qc.setQueryData(['deals'], deals);
  qc.setQueryData(['organizations'], []);
  qc.setQueryData(['contacts'], []);

  return {
    qc,
    ...render(
      <QueryClientProvider client={qc}>
        <ToastProvider>
          <MemoryRouter initialEntries={['/pipeline']}>
            <Routes>
              <Route path="/pipeline" element={<Pipeline />} />
              <Route path="/deals/:id" element={<DealDetailStub />} />
            </Routes>
          </MemoryRouter>
        </ToastProvider>
      </QueryClientProvider>,
    ),
  };
}

function DndTestWrapper({ children }: { children: ReactNode }) {
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));
  return <DndContext sensors={sensors}>{children}</DndContext>;
}

function dragEvent(activeId: string, overId: string | null) {
  return {
    active: {
      id: activeId,
      data: { current: {} },
      rect: { current: { initial: null, translated: null } },
    },
    over: overId
      ? {
          id: overId,
          data: { current: {} },
          rect: { width: 0, height: 0, top: 0, left: 0, bottom: 0, right: 0 },
          disabled: false,
        }
      : null,
    activatorEvent: new Event('pointerdown'),
    collisions: null,
    delta: { x: 0, y: 0 },
  };
}

beforeEach(() => {
  latestDndProps = null;
  mockedOverId = null;
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('Pipeline page', () => {
  it('renders summary panel, 4 open columns, and 2 folded columns', () => {
    mockFetch();
    renderPipeline();

    const summary = screen.getByRole('region', { name: 'Pipeline summary' });
    expect(within(summary).getByText('Open value · 5 deals')).toBeInTheDocument();
    expect(within(summary).getByText('$12,000')).toBeInTheDocument();
    expect(within(summary).getByText('Expected revenue')).toBeInTheDocument();
    expect(within(summary).getByText('$4,300')).toBeInTheDocument();
    expect(within(summary).getByTitle('New: $3,000')).toBeInTheDocument();
    expect(within(summary).getByText('New 25%')).toBeInTheDocument();
    expect(within(summary).getByText('Qualified 33%')).toBeInTheDocument();
    expect(within(summary).getByText('Proposal 25%')).toBeInTheDocument();
    expect(within(summary).getByText('Negotiation 17%')).toBeInTheDocument();

    for (const label of ['New', 'Qualified', 'Proposal', 'Negotiation']) {
      expect(screen.getByRole('region', { name: label })).toBeInTheDocument();
    }
    expect(screen.getByRole('button', { name: 'Won (1)' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Lost (1)' })).toBeInTheDocument();
  });

  it('filters visible cards without changing column or summary totals', async () => {
    mockFetch();
    renderPipeline();

    const filterInput = screen.getByRole('searchbox', { name: 'Filter cards' });
    await userEvent.type(filterInput, 'Fabrikam');

    expect(screen.getByText('Sensor Fleet')).toBeInTheDocument();
    expect(screen.queryByText('Cloud Migration')).not.toBeInTheDocument();
    expect(screen.queryByText('Security Audit')).not.toBeInTheDocument();
    expect(screen.queryByText('ERP Rollout')).not.toBeInTheDocument();
    expect(screen.queryByText('Renewal Contract')).not.toBeInTheDocument();

    const summary = screen.getByRole('region', { name: 'Pipeline summary' });
    expect(within(summary).getByText('Open value · 5 deals')).toBeInTheDocument();
    expect(within(summary).getByText('$12,000')).toBeInTheDocument();

    const newCol = screen.getByRole('region', { name: 'New' });
    expect(within(newCol).getByText('2')).toBeInTheDocument();
    expect(within(newCol).getByText('$3,000')).toBeInTheDocument();
  });

  it('opens DealForm for the clicked column stage and from the page header', async () => {
    mockFetch();
    renderPipeline();

    await userEvent.click(screen.getByRole('button', { name: 'Add deal in Proposal' }));
    const dialog = screen.getByRole('dialog', { name: 'Add deal' });
    expect(within(dialog).getByLabelText('Stage')).toHaveValue('proposal');
    expect(within(dialog).getByLabelText('Probability')).toHaveValue('50');

    await userEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog', { name: 'Add deal' })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Add deal' }));
    const headerDialog = screen.getByRole('dialog', { name: 'Add deal' });
    expect(within(headerDialog).getByLabelText('Stage')).toHaveValue('new');
  });

  it('opens, switches, and closes Won/Lost ClosedDealsPanel and navigates on deal click', async () => {
    mockFetch();
    renderPipeline();

    const wonBtn = screen.getByRole('button', { name: 'Won (1)' });
    const lostBtn = screen.getByRole('button', { name: 'Lost (1)' });

    expect(wonBtn).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(wonBtn);
    expect(wonBtn).toHaveAttribute('aria-expanded', 'true');

    const wonPanel = screen.getByRole('complementary', { name: 'Won deals' });
    expect(within(wonPanel).getByText('Annual License')).toBeInTheDocument();

    await userEvent.click(lostBtn);
    expect(wonBtn).toHaveAttribute('aria-expanded', 'false');
    expect(lostBtn).toHaveAttribute('aria-expanded', 'true');
    const lostPanel = screen.getByRole('complementary', { name: 'Lost deals' });
    expect(within(lostPanel).getByText('Legacy Upgrade')).toBeInTheDocument();

    await userEvent.click(lostBtn);
    expect(screen.queryByRole('complementary', { name: 'Lost deals' })).not.toBeInTheDocument();

    await userEvent.click(wonBtn);
    await userEvent.click(screen.getByRole('button', { name: 'Close panel' }));
    expect(screen.queryByRole('complementary', { name: 'Won deals' })).not.toBeInTheDocument();

    await userEvent.click(wonBtn);
    await userEvent.click(screen.getByRole('link', { name: 'Annual License' }));
    expect(screen.getByTestId('deal-detail-route')).toHaveTextContent('Deal detail 6');
  });

  it('handles drag start, over, end across columns, and cancel', async () => {
    const fetchSpy = mockFetch();
    renderPipeline();

    expect(latestDndProps).not.toBeNull();

    // Drag start shows DragOverlay
    act(() => {
      latestDndProps!.onDragStart?.(dragEvent('deal-1', null) as unknown as DragStartEvent);
    });
    expect(document.querySelector('.dc.drag-overlay')).toHaveTextContent('Cloud Migration');

    // Drag over moves card optimistically into Proposal column and updates summary expected revenue
    act(() => {
      latestDndProps!.onDragOver?.(dragEvent('deal-1', 'col-proposal') as unknown as DragOverEvent);
    });
    const proposalCol = screen.getByRole('region', { name: 'Proposal' });
    expect(within(proposalCol).getByText('Cloud Migration')).toBeInTheDocument();
    const summary = screen.getByRole('region', { name: 'Pipeline summary' });
    expect(within(summary).getByText('$4,700')).toBeInTheDocument();

    // Drag cancel resets live state and overlay without calling move API
    act(() => {
      latestDndProps!.onDragCancel?.({ active: dragEvent('deal-1', null).active } as never);
    });
    expect(document.querySelector('.dc.drag-overlay')).toBeNull();
    expect(
      within(screen.getByRole('region', { name: 'New' })).getByText('Cloud Migration'),
    ).toBeInTheDocument();
    expect(fetchSpy.mock.calls.some(([url]) => String(url).includes('/move'))).toBe(false);

    // Drag start -> over -> end commits move via API
    act(() => {
      latestDndProps!.onDragStart?.(dragEvent('deal-1', null) as unknown as DragStartEvent);
    });
    act(() => {
      latestDndProps!.onDragOver?.(dragEvent('deal-1', 'deal-4') as unknown as DragOverEvent);
    });
    await act(async () => {
      await latestDndProps!.onDragEnd?.(
        dragEvent('deal-1', 'col-proposal') as unknown as DragEndEvent,
      );
    });

    await waitFor(() => {
      const moveCall = fetchSpy.mock.calls.find(([url]) => String(url) === '/api/deals/1/move');
      expect(moveCall).toBeTruthy();
      expect(JSON.parse(String(moveCall![1]!.body))).toEqual({
        stage: 'proposal',
        before_id: null,
        after_id: 4,
      });
    });
  });

  it('closes ClosedDealsPanel when dragging a closed deal back to an open column and skips no-op drops', async () => {
    const fetchSpy = mockFetch();
    renderPipeline();

    // Drop with no over target skips API call
    act(() => {
      latestDndProps!.onDragStart?.(dragEvent('deal-3', null) as unknown as DragStartEvent);
    });
    await act(async () => {
      await latestDndProps!.onDragEnd?.(dragEvent('deal-3', null) as unknown as DragEndEvent);
    });
    expect(fetchSpy.mock.calls.some(([url]) => String(url).includes('/move'))).toBe(false);

    // No-op drop back to same spot skips API call
    act(() => {
      latestDndProps!.onDragStart?.(dragEvent('deal-3', null) as unknown as DragStartEvent);
    });
    await act(async () => {
      await latestDndProps!.onDragEnd?.(
        dragEvent('deal-3', 'col-qualified') as unknown as DragEndEvent,
      );
    });
    expect(fetchSpy.mock.calls.some(([url]) => String(url).includes('/move'))).toBe(false);

    // Open Won panel, drag deal-6 to col-new
    await userEvent.click(screen.getByRole('button', { name: 'Won (1)' }));
    expect(screen.getByRole('complementary', { name: 'Won deals' })).toBeInTheDocument();

    act(() => {
      latestDndProps!.onDragStart?.(dragEvent('deal-6', null) as unknown as DragStartEvent);
    });
    await act(async () => {
      await latestDndProps!.onDragEnd?.(dragEvent('deal-6', 'col-new') as unknown as DragEndEvent);
    });

    expect(screen.queryByRole('complementary', { name: 'Won deals' })).not.toBeInTheDocument();
    const moveCall = fetchSpy.mock.calls.find(([url]) => String(url) === '/api/deals/6/move');
    expect(moveCall).toBeTruthy();
  });

  it('rolls back deal position and shows an error toast when move API fails', async () => {
    mockFetch({
      moveHandler: async () => jsonResponse({ message: 'Server error' }, 500),
    });
    renderPipeline();

    act(() => {
      latestDndProps!.onDragStart?.(dragEvent('deal-1', null) as unknown as DragStartEvent);
    });
    act(() => {
      latestDndProps!.onDragOver?.(dragEvent('deal-1', 'col-proposal') as unknown as DragOverEvent);
    });
    await act(async () => {
      await latestDndProps!.onDragEnd?.(
        dragEvent('deal-1', 'col-proposal') as unknown as DragEndEvent,
      );
    });

    await waitFor(() => {
      expect(
        screen.getByText("Couldn't move deal. It was returned to its previous spot."),
      ).toBeInTheDocument();
    });

    const newCol = screen.getByRole('region', { name: 'New' });
    const proposalCol = screen.getByRole('region', { name: 'Proposal' });
    expect(within(newCol).getByText('Cloud Migration')).toBeInTheDocument();
    expect(within(proposalCol).queryByText('Cloud Migration')).not.toBeInTheDocument();
  });
});

describe('PipelineColumn and DealCard', () => {
  it('renders column header stats, meter width, over class, and triggers onAdd', async () => {
    const onAdd = vi.fn();
    const onOpen = vi.fn();
    mockedOverId = 'col-proposal';

    const deal = makeDeal({ id: 10, stage: 'proposal', value_cents: 250_000, probability: 50 });
    render(
      <DndTestWrapper>
        <PipelineColumn
          stage="proposal"
          label="Proposal"
          deals={[deal]}
          summary={{ count: 1, valueCents: 250_000, expectedCents: 125_000 }}
          maxValueCents={500_000}
          onAdd={onAdd}
          onOpen={onOpen}
        />
      </DndTestWrapper>,
    );

    const col = screen.getByRole('region', { name: 'Proposal' });
    const head = col.querySelector('.chead') as HTMLElement;
    expect(within(head).getByText('Proposal')).toBeInTheDocument();
    expect(within(head).getByText('1')).toBeInTheDocument();
    expect(within(head).getByText('$2,500')).toBeInTheDocument();
    expect(within(head).getByText('$1,250')).toBeInTheDocument();
    expect(col.querySelector('.meter > div')).toHaveStyle({ width: '50%' });
    expect(col.querySelector('.cards')).toHaveClass('over');

    await userEvent.click(within(col).getByRole('button', { name: 'Add deal in Proposal' }));
    expect(onAdd).toHaveBeenCalledWith('proposal');
  });

  it('renders DealCard late badge, contact initials when present, omits when null, and navigates on click or Enter', async () => {
    const onOpen = vi.fn();
    const withContact = makeDeal({
      id: 21,
      name: 'Alpha Deal',
      main_contact_name: 'Priya Shah',
      organization_name: 'Northwind Traders',
      is_late: true,
      close_date: '2026-11-10',
      probability: 40,
      value_cents: 150_000,
    });
    const withoutContact = makeDeal({
      id: 22,
      name: 'Beta Deal',
      main_contact_name: null,
      organization_name: 'Contoso',
      is_late: false,
      close_date: '2026-12-20',
    });
    const bareDeal = makeDeal({
      id: 23,
      name: 'Gamma Deal',
      main_contact_name: null,
      organization_name: null,
      is_late: false,
      close_date: null,
    });

    render(
      <DndTestWrapper>
        <DealCard deal={withContact} onOpen={onOpen} />
        <DealCard deal={withoutContact} onOpen={onOpen} />
        <DealCard deal={bareDeal} onOpen={onOpen} />
      </DndTestWrapper>,
    );

    const alphaCard = screen.getByRole('button', { name: /Alpha Deal/ });
    expect(within(alphaCard).getByText('Late')).toHaveClass('badge', 'badge-late');
    expect(within(alphaCard).getByText('PS')).toHaveClass('ini');
    expect(within(alphaCard).getByText('Priya Shah · Northwind Traders')).toBeInTheDocument();
    expect(within(alphaCard).getByText('10 Nov')).toHaveClass('late', 'mono');
    expect(within(alphaCard).getByText('40%')).toBeInTheDocument();

    const betaCard = screen.getByRole('button', { name: /Beta Deal/ });
    expect(within(betaCard).queryByText('Late')).not.toBeInTheDocument();
    expect(betaCard.querySelector('.ini')).toBeNull();
    expect(within(betaCard).getByText('Contoso')).toBeInTheDocument();
    expect(within(betaCard).getByText('20 Dec')).toHaveClass('dt', 'mono');

    const gammaCard = screen.getByRole('button', { name: /Gamma Deal/ });
    expect(gammaCard.querySelector('.who')).toBeNull();
    expect(gammaCard.querySelector('.ini')).toBeNull();

    await userEvent.click(alphaCard);
    expect(onOpen).toHaveBeenCalledWith(withContact);

    onOpen.mockClear();
    fireEvent.keyDown(betaCard, { key: ' ' });
    expect(onOpen).not.toHaveBeenCalled();

    fireEvent.keyDown(within(betaCard).getByText('Beta Deal'), { key: 'Enter' });
    expect(onOpen).not.toHaveBeenCalled();

    fireEvent.keyDown(betaCard, { key: 'Enter' });
    expect(onOpen).toHaveBeenCalledWith(withoutContact);
  });
});

describe('FoldedColumn and ClosedDealsPanel', () => {
  it('renders FoldedColumn count, value, over state, and calls onToggle', async () => {
    const onToggle = vi.fn();
    mockedOverId = 'col-won';

    render(
      <DndTestWrapper>
        <FoldedColumn
          stage="won"
          label="Won"
          summary={{ count: 3, valueCents: 950_000, expectedCents: 950_000 }}
          open
          onToggle={onToggle}
        />
        <FoldedColumn
          stage="lost"
          label="Lost"
          summary={{ count: 2, valueCents: 120_000, expectedCents: 0 }}
          open={false}
          onToggle={onToggle}
        />
      </DndTestWrapper>,
    );

    const wonBtn = screen.getByRole('button', { name: 'Won (3)' });
    expect(wonBtn).toHaveAttribute('aria-expanded', 'true');
    expect(wonBtn).toHaveClass('fold', 'over-won');
    expect(within(wonBtn).getByText('3')).toBeInTheDocument();
    expect(within(wonBtn).getByText('$9,500')).toBeInTheDocument();

    const lostBtn = screen.getByRole('button', { name: 'Lost (2)' });
    expect(lostBtn).toHaveAttribute('aria-expanded', 'false');
    expect(lostBtn).toHaveClass('fold');
    expect(lostBtn).not.toHaveClass('over-lost');
    expect(within(lostBtn).getByText('2')).toBeInTheDocument();
    expect(within(lostBtn).getByText('$1,200')).toBeInTheDocument();

    await userEvent.click(wonBtn);
    expect(onToggle).toHaveBeenCalledWith('won');
  });

  it('renders ClosedDealsPanel empty state, populated deals, deal link click, and close button', async () => {
    const onClose = vi.fn();
    const onOpenDeal = vi.fn();

    const { rerender } = render(
      <MemoryRouter>
        <DndTestWrapper>
          <ClosedDealsPanel stage="won" deals={[]} onClose={onClose} onOpenDeal={onOpenDeal} />
        </DndTestWrapper>
      </MemoryRouter>,
    );

    const emptyPanel = screen.getByRole('complementary', { name: 'Won deals' });
    expect(within(emptyPanel).getByText('· 0')).toBeInTheDocument();
    expect(within(emptyPanel).getByText('No won deals yet.')).toBeInTheDocument();

    const wonDeal = makeDeal({
      id: 31,
      name: 'Enterprise Suite',
      stage: 'won',
      value_cents: 750_000,
      organization_name: 'Northwind Traders',
      close_date: '2026-11-30',
    });
    const noOrgDeal = makeDeal({
      id: 32,
      name: 'Small Pilot',
      stage: 'lost',
      value_cents: 50_000,
      organization_name: null,
      close_date: null,
    });

    rerender(
      <MemoryRouter>
        <DndTestWrapper>
          <ClosedDealsPanel
            stage="lost"
            deals={[wonDeal, noOrgDeal]}
            onClose={onClose}
            onOpenDeal={onOpenDeal}
          />
        </DndTestWrapper>
      </MemoryRouter>,
    );

    const panel = screen.getByRole('complementary', { name: 'Lost deals' });
    expect(within(panel).getByText('· 2')).toBeInTheDocument();
    expect(within(panel).getByText('$7,500')).toBeInTheDocument();
    expect(within(panel).getByText('Northwind Traders · 30 Nov 2026')).toBeInTheDocument();
    expect(within(panel).getByText('$500')).toBeInTheDocument();
    expect(within(panel).getByText('No organization')).toBeInTheDocument();

    const link = within(panel).getByRole('link', { name: 'Enterprise Suite' });
    expect(link).toHaveAttribute('href', '/deals/31');
    await userEvent.click(link);
    expect(onOpenDeal).toHaveBeenCalledWith(wonDeal);

    await userEvent.click(within(panel).getByRole('button', { name: 'Close panel' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
