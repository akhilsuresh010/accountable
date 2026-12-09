import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App';
import { TEST_SESSION_STORAGE_KEY } from '../auth/auth';
import type {
  Contact,
  Dashboard,
  Deal,
  DeleteImpact,
  Meta,
  Organization,
  TimelineEntry,
} from '../api/types';
import Timeline from '../components/Timeline';
import { ToastProvider } from '../components/Toast';
import ActivityForm from '../components/forms/ActivityForm';
import ContactForm from '../components/forms/ContactForm';
import DealForm from '../components/forms/DealForm';
import OrganizationForm from '../components/forms/OrganizationForm';
import ContactPage from './ContactPage';
import Contacts from './Contacts';
import DealPage from './DealPage';
import Deals from './Deals';
import OrganizationPage from './OrganizationPage';
import Organizations from './Organizations';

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
  today: '2026-12-01',
};

const ORGS: Organization[] = [
  {
    id: 1,
    name: 'Acme Logistics',
    website: 'acme.example.com',
    industry: 'Freight',
    notes: 'Key enterprise prospect',
    contact_count: 2,
    open_deal_count: 1,
    open_value_cents: 250000,
    created_by_name: 'Alex Rivera',
    updated_by_name: 'Priya Shah',
  },
  {
    id: 2,
    name: 'Northstar Bio',
    website: 'https://northstar.example.org',
    industry: 'Biotech',
    notes: null,
    contact_count: 0,
    open_deal_count: 0,
    open_value_cents: 0,
    created_by_name: 'Sample data',
    updated_by_name: 'Sample data',
  },
];

const CONTACTS: Contact[] = [
  {
    id: 10,
    name: 'Priya Shah',
    email: 'priya@acme.example.com',
    phone: '555-0100',
    job_title: 'VP Operations',
    organization_id: 1,
    organization_name: 'Acme Logistics',
    status: 'qualified',
    created_by_name: 'Alex Rivera',
    updated_by_name: 'Sam Lee',
  },
  {
    id: 11,
    name: 'Liam Carter',
    email: 'liam@northstar.example.org',
    phone: null,
    job_title: 'Director',
    organization_id: 2,
    organization_name: 'Northstar Bio',
    status: 'lead',
    created_by_name: 'Sample data',
    updated_by_name: 'Sample data',
  },
  {
    id: 12,
    name: 'Maya Lin',
    email: null,
    phone: '555-0199',
    job_title: 'COO',
    organization_id: 1,
    organization_name: 'Acme Logistics',
    status: 'customer',
    created_by_name: 'Sample data',
    updated_by_name: 'Sample data',
  },
];

const DEALS: Deal[] = [
  {
    id: 20,
    name: 'Fleet rollout',
    organization_id: 1,
    organization_name: 'Acme Logistics',
    main_contact_id: 10,
    main_contact_name: 'Priya Shah',
    stage: 'proposal',
    value_cents: 250000,
    probability: 50,
    close_date: '2026-12-20',
    position: 1,
    expected_value_cents: 125000,
    is_late: false,
    created_by_name: 'Alex Rivera',
    updated_by_name: 'Priya Shah',
  },
  {
    id: 21,
    name: 'Lab renewal',
    organization_id: 2,
    organization_name: 'Northstar Bio',
    main_contact_id: 11,
    main_contact_name: 'Liam Carter',
    stage: 'won',
    value_cents: 100000,
    probability: 100,
    close_date: '2026-11-15',
    position: 1,
    expected_value_cents: 100000,
    is_late: false,
    created_by_name: 'Sample data',
    updated_by_name: 'Sample data',
  },
];

const TIMELINE_ENTRIES: TimelineEntry[] = [
  {
    kind: 'activity',
    id: 31,
    at: '2026-12-01T11:00:00',
    type: 'call',
    description: 'Pricing follow-up call',
    occurred_at: '2026-12-01T11:00:00',
    contact_id: 10,
    contact_name: 'Priya Shah',
    deal_id: 20,
    deal_name: 'Fleet rollout',
    follow_up_date: '2026-12-05',
    done: false,
    task_status: 'upcoming',
    from_stage: null,
    to_stage: null,
    created_by_name: 'Alex Rivera',
    updated_by_name: 'Alex Rivera',
    author_name: 'Alex Rivera',
  },
  {
    kind: 'activity',
    id: 32,
    at: '2026-11-30T09:00:00',
    type: 'email',
    description: 'Sent contract draft',
    occurred_at: '2026-11-30T09:00:00',
    contact_id: 10,
    contact_name: 'Priya Shah',
    deal_id: 20,
    deal_name: 'Fleet rollout',
    follow_up_date: '2026-11-30',
    done: true,
    task_status: null,
    from_stage: null,
    to_stage: null,
    created_by_name: 'Sample data',
    updated_by_name: 'Sample data',
    author_name: 'Sample data',
  },
];

const DASHBOARD: Dashboard = {
  today: '2026-12-01',
  headline: {
    open_value_cents: 250000,
    open_count: 1,
    expected_cents: 125000,
    won_this_month_cents: 0,
    won_this_month_count: 0,
    won_today_count: 0,
    overdue_count: 0,
    due_now_count: 0,
    late_deal_count: 0,
  },
  months: [{ month: '2026-12', revenue_cents: 0, deals_won: 0 }],
  stages: [{ stage: 'proposal', count: 1, value_cents: 250000, expected_cents: 125000 }],
  funnel: [{ stage: 'proposal', value_cents: 250000, count: 1 }],
  recent: [],
  follow_ups: { due_now: [], coming_up: [] },
};

function jsonResponse(body: unknown, status = 200): Response {
  if (status === 204) return new Response(null, { status: 204 });
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

type MockRouteResult = { status?: number; body?: unknown } | Promise<Response>;
type FetchHandler = (method: string, path: string, body: unknown) => MockRouteResult;

function defaultApiHandler(method: string, path: string): { status?: number; body?: unknown } {
  const routes: Record<string, unknown> = {
    'GET /api/auth/config': {
      supabase_url: '',
      supabase_publishable_key: '',
      test_mode: true,
    },
    'GET /api/meta': META,
    'GET /api/dashboard': DASHBOARD,
    'GET /api/organizations': ORGS,
    'GET /api/contacts': CONTACTS,
    'GET /api/deals': DEALS,
    'GET /api/organizations/1': ORGS[0],
    'GET /api/organizations/1/related': { contacts: [CONTACTS[0], CONTACTS[2]], deals: [DEALS[0]] },
    'GET /api/contacts/10': CONTACTS[0],
    'GET /api/contacts/10/timeline': TIMELINE_ENTRIES,
    'GET /api/deals/20': DEALS[0],
    'GET /api/deals/20/timeline': TIMELINE_ENTRIES,
    'GET /api/organizations/1/delete-impact': {
      name: 'Acme Logistics',
      contacts: 2,
      deals: 1,
    } satisfies DeleteImpact,
    'GET /api/contacts/10/delete-impact': {
      name: 'Priya Shah',
      activities: 2,
      deals: 1,
    } satisfies DeleteImpact,
    'GET /api/deals/20/delete-impact': {
      name: 'Fleet rollout',
      activities: 2,
      stage_changes: 1,
    } satisfies DeleteImpact,
  };
  const key = `${method} ${path}`;
  if (key in routes) return { body: routes[key] };
  if (method === 'DELETE') return { status: 204 };
  return { status: 404, body: { message: 'Not found' } };
}

function mockFetch(custom?: FetchHandler) {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const url =
      typeof input === 'string' ? input : input instanceof URL ? input.pathname : input.url;
    const method = (init?.method ?? 'GET').toUpperCase();
    const body = init?.body ? JSON.parse(String(init.body)) : undefined;
    if (custom) {
      const res = await custom(method, url, body);
      if (res instanceof Response) return res;
      if (res.status !== undefined || res.body !== undefined) {
        return jsonResponse(res.body, res.status ?? 200);
      }
    }
    const fallback = defaultApiHandler(method, url);
    return jsonResponse(fallback.body, fallback.status ?? 200);
  });
}

function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
}

function LocationProbe() {
  const loc = useLocation();
  return <div data-testid="location">{loc.pathname}</div>;
}

function renderWithAppProviders(ui: ReactNode, initialEntries: string[] = ['/']) {
  const qc = makeQueryClient();
  return render(
    <QueryClientProvider client={qc}>
      <ToastProvider>
        <MemoryRouter initialEntries={initialEntries}>
          {ui}
          <LocationProbe />
        </MemoryRouter>
      </ToastProvider>
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem(
    TEST_SESSION_STORAGE_KEY,
    JSON.stringify({
      access_token: 'test-token',
      user: { id: 'u1', email: 'alex@example.com', full_name: 'Alex Rivera' },
    }),
  );
  if (!globalThis.ResizeObserver) {
    globalThis.ResizeObserver = class ResizeObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }
});

afterEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
});

describe('App routing', () => {
  it('renders SignIn when signed out', async () => {
    localStorage.clear();
    mockFetch();
    renderWithAppProviders(<App />, ['/pipeline']);

    expect(await screen.findByRole('button', { name: 'Sign in' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Pipeline' })).not.toBeInTheDocument();
  });

  it.each([
    { path: '/', heading: 'Dashboard', activeTab: 'Dashboard' },
    { path: '/pipeline', heading: 'Pipeline', activeTab: 'Pipeline' },
    { path: '/deals', heading: 'Deals', activeTab: 'Deals' },
    { path: '/contacts', heading: 'Contacts', activeTab: 'Contacts' },
    { path: '/organizations', heading: 'Organizations', activeTab: 'Organizations' },
  ])('routes $path to $heading', async ({ path, heading, activeTab }) => {
    mockFetch();
    renderWithAppProviders(<App />, [path]);

    expect(
      await screen.findByRole('heading', { level: 1, name: new RegExp(`^${heading}`) }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: activeTab })).toHaveAttribute('aria-current', 'page');
  });

  it('redirects unknown routes to Dashboard', async () => {
    mockFetch();
    renderWithAppProviders(<App />, ['/no-such-page']);

    expect(await screen.findByRole('heading', { level: 1, name: 'Dashboard' })).toBeInTheDocument();
    expect(screen.getByTestId('location')).toHaveTextContent('/');
  });
});

describe('Organizations list page', () => {
  it('renders rows, opens Add/Edit/Delete dialogs, and navigates on row click', async () => {
    mockFetch();
    renderWithAppProviders(<Organizations />, ['/organizations']);

    expect(await screen.findByText('Acme Logistics')).toBeInTheDocument();
    expect(screen.getByText('Northstar Bio')).toBeInTheDocument();
    expect(screen.getByText('$2,500')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Add organization' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Add organization' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    await userEvent.click(screen.getByRole('button', { name: 'Edit Acme Logistics' }));
    expect(screen.getByRole('heading', { name: 'Edit Acme Logistics' })).toBeInTheDocument();
    expect(screen.getByLabelText('Name')).toHaveValue('Acme Logistics');
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    await userEvent.click(screen.getByRole('button', { name: 'Delete Acme Logistics' }));
    expect(
      await screen.findByRole('heading', { name: 'Delete Acme Logistics?' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Its 2 contacts and 1 deal will be kept, with no organization.'),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    await userEvent.click(screen.getByText('Northstar Bio'));
    expect(screen.getByTestId('location')).toHaveTextContent('/organizations/2');
  });
});

describe('Contacts list page', () => {
  it('renders rows, filters by status, opens Add/Edit/Delete dialogs, and navigates on row click', async () => {
    mockFetch();
    renderWithAppProviders(<Contacts />, ['/contacts']);

    expect(await screen.findByText('Priya Shah')).toBeInTheDocument();
    expect(screen.getByText('Liam Carter')).toBeInTheDocument();
    expect(screen.getByText('Maya Lin')).toBeInTheDocument();

    const filterGroup = screen.getByRole('group', { name: 'Status filter' });
    await userEvent.click(within(filterGroup).getByRole('button', { name: /Lead/ }));
    expect(within(filterGroup).getByRole('button', { name: /Lead/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByText('Liam Carter')).toBeInTheDocument();
    expect(screen.queryByText('Priya Shah')).not.toBeInTheDocument();
    expect(screen.queryByText('Maya Lin')).not.toBeInTheDocument();

    await userEvent.click(within(filterGroup).getByRole('button', { name: /Customer/ }));
    expect(screen.getByText('Maya Lin')).toBeInTheDocument();
    expect(screen.queryByText('Liam Carter')).not.toBeInTheDocument();

    await userEvent.click(within(filterGroup).getByRole('button', { name: /All/ }));
    expect(screen.getByText('Priya Shah')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Add contact' }));
    expect(screen.getByRole('heading', { name: 'Add contact' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    await userEvent.click(screen.getByRole('button', { name: 'Edit Priya Shah' }));
    expect(screen.getByRole('heading', { name: 'Edit Priya Shah' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    await userEvent.click(screen.getByRole('button', { name: 'Delete Priya Shah' }));
    expect(await screen.findByRole('heading', { name: 'Delete Priya Shah?' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    await userEvent.click(screen.getByText('Priya Shah'));
    expect(screen.getByTestId('location')).toHaveTextContent('/contacts/10');
  });
});

describe('Deals list page', () => {
  it('renders rows, opens Add/Edit/Delete dialogs, and navigates on row click', async () => {
    mockFetch();
    renderWithAppProviders(<Deals />, ['/deals']);

    expect(await screen.findByText('Fleet rollout')).toBeInTheDocument();
    expect(screen.getByText('Lab renewal')).toBeInTheDocument();
    expect(screen.getByText('50%')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Add deal' }));
    expect(screen.getByRole('heading', { name: 'Add deal' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    await userEvent.click(screen.getByRole('button', { name: 'Edit Fleet rollout' }));
    expect(screen.getByRole('heading', { name: 'Edit Fleet rollout' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    await userEvent.click(screen.getByRole('button', { name: 'Delete Fleet rollout' }));
    expect(
      await screen.findByRole('heading', { name: 'Delete Fleet rollout?' }),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    await userEvent.click(screen.getByText('Fleet rollout'));
    expect(screen.getByTestId('location')).toHaveTextContent('/deals/20');
  });
});

describe('OrganizationPage', () => {
  it('shows loading skeleton while pending', () => {
    mockFetch(() => new Promise<Response>(() => {}));
    renderWithAppProviders(
      <Routes>
        <Route path="/organizations/:id" element={<OrganizationPage />} />
        <Route path="/organizations" element={<div>Organizations list</div>} />
      </Routes>,
      ['/organizations/1'],
    );

    expect(screen.getByLabelText('Loading')).toBeInTheDocument();
  });

  it('shows 404 message and back link when missing', async () => {
    mockFetch();
    renderWithAppProviders(
      <Routes>
        <Route path="/organizations/:id" element={<OrganizationPage />} />
      </Routes>,
      ['/organizations/999'],
    );

    expect(await screen.findByText('That record no longer exists.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to organizations' })).toHaveAttribute(
      'href',
      '/organizations',
    );
  });

  it('renders related contacts, deals, links, and opens Edit/Delete/Add modals', async () => {
    mockFetch();
    renderWithAppProviders(
      <Routes>
        <Route path="/organizations/:id" element={<OrganizationPage />} />
        <Route path="/organizations" element={<div>Organizations list</div>} />
      </Routes>,
      ['/organizations/1'],
    );

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Acme Logistics' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'acme.example.com' })).toHaveAttribute(
      'href',
      'https://acme.example.com',
    );
    expect(screen.getByRole('link', { name: 'Priya Shah' })).toHaveAttribute(
      'href',
      '/contacts/10',
    );
    expect(screen.getByRole('link', { name: 'Fleet rollout' })).toHaveAttribute(
      'href',
      '/deals/20',
    );
    expect(screen.getByText('Added by')).toBeInTheDocument();
    expect(screen.getByText('Last changed by')).toBeInTheDocument();
    expect(screen.getByText('Alex Rivera')).toBeInTheDocument();
    expect(screen.getByText('Priya Shah', { selector: '.fact .v' })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Edit' }));
    expect(screen.getByRole('heading', { name: 'Edit Acme Logistics' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    await userEvent.click(screen.getByRole('button', { name: 'Add contact' }));
    expect(screen.getByRole('heading', { name: 'Add contact' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    await userEvent.click(screen.getByRole('button', { name: 'Add deal' }));
    expect(screen.getByRole('heading', { name: 'Add deal' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    await userEvent.click(screen.getByRole('button', { name: 'Delete' }));
    expect(
      await screen.findByRole('heading', { name: 'Delete Acme Logistics?' }),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Delete organization' }));
    await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent('/organizations'));
  });
});

describe('ContactPage', () => {
  it('shows loading skeleton while pending', () => {
    mockFetch(() => new Promise<Response>(() => {}));
    renderWithAppProviders(
      <Routes>
        <Route path="/contacts/:id" element={<ContactPage />} />
        <Route path="/contacts" element={<div>Contacts list</div>} />
      </Routes>,
      ['/contacts/10'],
    );

    expect(screen.getByLabelText('Loading')).toBeInTheDocument();
  });

  it('shows 404 message and back link when missing', async () => {
    mockFetch();
    renderWithAppProviders(
      <Routes>
        <Route path="/contacts/:id" element={<ContactPage />} />
      </Routes>,
      ['/contacts/999'],
    );

    expect(await screen.findByText('That record no longer exists.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to contacts' })).toHaveAttribute(
      'href',
      '/contacts',
    );
  });

  it('renders organization, deals, timeline, and opens Edit/Delete/Add deal modals', async () => {
    mockFetch();
    renderWithAppProviders(
      <Routes>
        <Route path="/contacts/:id" element={<ContactPage />} />
        <Route path="/contacts" element={<div>Contacts list</div>} />
      </Routes>,
      ['/contacts/10'],
    );

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Priya Shah' }),
    ).toBeInTheDocument();
    const orgLinks = screen.getAllByRole('link', { name: 'Acme Logistics' });
    expect(orgLinks.length).toBeGreaterThanOrEqual(1);
    expect(orgLinks[0]).toHaveAttribute('href', '/organizations/1');
    expect(screen.getByRole('link', { name: 'priya@acme.example.com' })).toHaveAttribute(
      'href',
      'mailto:priya@acme.example.com',
    );
    const dealLinks = await screen.findAllByRole('link', { name: 'Fleet rollout' });
    expect(dealLinks[0]).toHaveAttribute('href', '/deals/20');
    expect(screen.getByText('Pricing follow-up call')).toBeInTheDocument();
    expect(screen.getByText('Added by')).toBeInTheDocument();
    expect(screen.getByText('Last changed by')).toBeInTheDocument();
    expect(screen.getByText('Sam Lee')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Edit' }));
    expect(screen.getByRole('heading', { name: 'Edit Priya Shah' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    await userEvent.click(screen.getByRole('button', { name: 'Add deal' }));
    expect(screen.getByRole('heading', { name: 'Add deal' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    await userEvent.click(screen.getByRole('button', { name: 'Delete' }));
    expect(await screen.findByRole('heading', { name: 'Delete Priya Shah?' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Delete contact' }));
    await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent('/contacts'));
  });
});

describe('DealPage', () => {
  it('shows loading skeleton while pending', () => {
    mockFetch(() => new Promise<Response>(() => {}));
    renderWithAppProviders(
      <Routes>
        <Route path="/deals/:id" element={<DealPage />} />
        <Route path="/deals" element={<div>Deals list</div>} />
      </Routes>,
      ['/deals/20'],
    );

    expect(screen.getByLabelText('Loading')).toBeInTheDocument();
  });

  it('shows 404 message and back link when missing', async () => {
    mockFetch();
    renderWithAppProviders(
      <Routes>
        <Route path="/deals/:id" element={<DealPage />} />
      </Routes>,
      ['/deals/999'],
    );

    expect(await screen.findByText('That record no longer exists.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to deals' })).toHaveAttribute('href', '/deals');
  });

  it('renders organization/contact links, timeline, and opens Edit/Delete modals', async () => {
    mockFetch();
    renderWithAppProviders(
      <Routes>
        <Route path="/deals/:id" element={<DealPage />} />
        <Route path="/deals" element={<div>Deals list</div>} />
      </Routes>,
      ['/deals/20'],
    );

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Fleet rollout' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Acme Logistics' })).toHaveAttribute(
      'href',
      '/organizations/1',
    );
    expect(screen.getByRole('link', { name: 'Priya Shah' })).toHaveAttribute(
      'href',
      '/contacts/10',
    );
    expect(await screen.findByText('Pricing follow-up call')).toBeInTheDocument();
    expect(screen.getByText('Added by')).toBeInTheDocument();
    expect(screen.getByText('Last changed by')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Edit' }));
    expect(screen.getByRole('heading', { name: 'Edit Fleet rollout' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    await userEvent.click(screen.getByRole('button', { name: 'Delete' }));
    expect(
      await screen.findByRole('heading', { name: 'Delete Fleet rollout?' }),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Delete deal' }));
    await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent('/deals'));
  });
});

describe('Timeline interactions', () => {
  it('renders empty state and opens Log activity from empty state', async () => {
    mockFetch();
    renderWithAppProviders(<Timeline entries={[]} contactId={10} />);

    expect(screen.getByText('No activity yet. Log the first one.')).toBeInTheDocument();
    const logButtons = screen.getAllByRole('button', { name: 'Log activity' });
    expect(logButtons).toHaveLength(2);
    await userEvent.click(logButtons[1]!);

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Log activity' })).toBeInTheDocument();
  });

  it('supports Mark done, Reopen, Edit, and Delete confirmation', async () => {
    const doneCalls: { url: string; body: unknown }[] = [];
    const deleteCalls: string[] = [];
    mockFetch((method, path, body) => {
      if (method === 'POST' && path.endsWith('/done')) {
        doneCalls.push({ url: path, body });
        return { body: { ...TIMELINE_ENTRIES[0], done: (body as { done: boolean }).done } };
      }
      if (method === 'DELETE' && path.startsWith('/api/activities/')) {
        deleteCalls.push(path);
        return { status: 204 };
      }
      return {};
    });

    renderWithAppProviders(<Timeline entries={TIMELINE_ENTRIES} contactId={10} showDeal />);

    await userEvent.click(screen.getByRole('button', { name: 'Mark done' }));
    await waitFor(() => {
      expect(doneCalls).toContainEqual({ url: '/api/activities/31/done', body: { done: true } });
    });

    await userEvent.click(screen.getByRole('button', { name: 'Reopen' }));
    await waitFor(() => {
      expect(doneCalls).toContainEqual({ url: '/api/activities/32/done', body: { done: false } });
    });

    await userEvent.click(
      screen.getByRole('button', { name: 'Actions for Pricing follow-up call' }),
    );
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Edit' }));
    expect(screen.getByRole('heading', { name: 'Edit activity' })).toBeInTheDocument();
    expect(screen.getByLabelText('Description')).toHaveValue('Pricing follow-up call');
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    await userEvent.click(
      screen.getByRole('button', { name: 'Actions for Pricing follow-up call' }),
    );
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Delete' }));
    expect(
      await screen.findByRole('heading', { name: 'Delete this activity?' }),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Delete activity' }));

    await waitFor(() => {
      expect(deleteCalls).toEqual(['/api/activities/31']);
    });
  });
});

describe('Forms submit create, edit, and 422 API errors', () => {
  it('OrganizationForm submits create, edit, and shows 422 field error', async () => {
    const requests: { method: string; path: string; body: unknown }[] = [];
    let failNext = false;
    mockFetch((method, path, body) => {
      if ((method === 'POST' || method === 'PUT') && path.startsWith('/api/organizations')) {
        requests.push({ method, path, body });
        if (failNext) {
          return {
            status: 422,
            body: {
              message: 'Validation failed',
              errors: [{ field: 'name', message: 'Organization name already taken' }],
            },
          };
        }
        return { body: { ...ORGS[0], ...(body as object) } };
      }
      return {};
    });

    const onClose = vi.fn();
    const { rerender } = renderWithAppProviders(<OrganizationForm open onClose={onClose} />);
    await userEvent.type(screen.getByLabelText('Name'), 'Beacon Corp');
    await userEvent.type(screen.getByLabelText('Industry'), 'Software');
    await userEvent.type(screen.getByLabelText('Website'), 'beacon.example.com');
    await userEvent.click(screen.getByRole('button', { name: 'Save organization' }));

    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    expect(requests[0]).toEqual({
      method: 'POST',
      path: '/api/organizations',
      body: {
        name: 'Beacon Corp',
        website: 'beacon.example.com',
        industry: 'Software',
        notes: null,
      },
    });

    rerender(
      <QueryClientProvider client={makeQueryClient()}>
        <ToastProvider>
          <MemoryRouter>
            <OrganizationForm open initial={ORGS[0]} onClose={onClose} />
          </MemoryRouter>
        </ToastProvider>
      </QueryClientProvider>,
    );
    const nameInput = screen.getByLabelText('Name');
    await userEvent.clear(nameInput);
    await userEvent.type(nameInput, 'Acme Global');
    await userEvent.click(screen.getByRole('button', { name: 'Save organization' }));

    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(2));
    expect(requests[1]).toEqual({
      method: 'PUT',
      path: '/api/organizations/1',
      body: {
        name: 'Acme Global',
        website: 'acme.example.com',
        industry: 'Freight',
        notes: 'Key enterprise prospect',
      },
    });

    failNext = true;
    await userEvent.click(screen.getByRole('button', { name: 'Save organization' }));
    expect(await screen.findByText('Organization name already taken')).toBeInTheDocument();
  });

  it('ContactForm submits create, edit, and shows 422 field error', async () => {
    const requests: { method: string; path: string; body: unknown }[] = [];
    let failNext = false;
    mockFetch((method, path, body) => {
      if ((method === 'POST' || method === 'PUT') && path.startsWith('/api/contacts')) {
        requests.push({ method, path, body });
        if (failNext) {
          return {
            status: 422,
            body: { message: 'Email already used', field: 'email', errors: [] },
          };
        }
        return { body: { ...CONTACTS[0], ...(body as object) } };
      }
      return {};
    });

    const onClose = vi.fn();
    const { rerender } = renderWithAppProviders(
      <ContactForm open initialOrgId={1} onClose={onClose} />,
    );
    await userEvent.type(screen.getByLabelText('Name'), 'Samira Rao');
    await userEvent.selectOptions(screen.getByLabelText('Status'), 'qualified');
    await userEvent.type(screen.getByLabelText('Email'), 'samira@acme.example.com');
    await userEvent.click(screen.getByRole('button', { name: 'Save contact' }));

    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    expect(requests[0]).toEqual({
      method: 'POST',
      path: '/api/contacts',
      body: {
        name: 'Samira Rao',
        email: 'samira@acme.example.com',
        phone: null,
        job_title: null,
        organization_id: 1,
        status: 'qualified',
      },
    });

    rerender(
      <QueryClientProvider client={makeQueryClient()}>
        <ToastProvider>
          <MemoryRouter>
            <ContactForm open initial={CONTACTS[0]} onClose={onClose} />
          </MemoryRouter>
        </ToastProvider>
      </QueryClientProvider>,
    );
    const jobInput = screen.getByLabelText('Job title');
    await userEvent.clear(jobInput);
    await userEvent.type(jobInput, 'SVP Operations');
    await userEvent.click(screen.getByRole('button', { name: 'Save contact' }));

    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(2));
    expect(requests[1]).toEqual({
      method: 'PUT',
      path: '/api/contacts/10',
      body: {
        name: 'Priya Shah',
        email: 'priya@acme.example.com',
        phone: '555-0100',
        job_title: 'SVP Operations',
        organization_id: 1,
        status: 'qualified',
      },
    });

    failNext = true;
    await userEvent.click(screen.getByRole('button', { name: 'Save contact' }));
    expect(await screen.findByText('Email already used')).toBeInTheDocument();
  });

  it('DealForm submits create, edit, and maps 422 value_cents error to Value field', async () => {
    const requests: { method: string; path: string; body: unknown }[] = [];
    let failNext = false;
    mockFetch((method, path, body) => {
      if ((method === 'POST' || method === 'PUT') && path.startsWith('/api/deals')) {
        requests.push({ method, path, body });
        if (failNext) {
          return {
            status: 422,
            body: { message: 'Value too high', field: 'value_cents', errors: [] },
          };
        }
        return { body: { ...DEALS[0], ...(body as object) } };
      }
      return {};
    });

    const onClose = vi.fn();
    const { rerender } = renderWithAppProviders(
      <DealForm open initialOrgId={1} initialContactId={10} onClose={onClose} />,
    );
    await userEvent.type(screen.getByLabelText('Name'), 'Warehouse expansion');
    await userEvent.type(screen.getByLabelText('Value'), '1200');
    await userEvent.click(screen.getByRole('button', { name: 'Save deal' }));

    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    expect(requests[0]).toEqual({
      method: 'POST',
      path: '/api/deals',
      body: {
        name: 'Warehouse expansion',
        organization_id: 1,
        main_contact_id: 10,
        stage: 'new',
        value_cents: 120000,
        probability: 10,
        close_date: null,
      },
    });

    rerender(
      <QueryClientProvider client={makeQueryClient()}>
        <ToastProvider>
          <MemoryRouter>
            <DealForm open initial={DEALS[0]} onClose={onClose} />
          </MemoryRouter>
        </ToastProvider>
      </QueryClientProvider>,
    );
    const dealName = screen.getByLabelText('Name');
    await userEvent.clear(dealName);
    await userEvent.type(dealName, 'Fleet rollout Phase 2');
    await userEvent.click(screen.getByRole('button', { name: 'Save deal' }));

    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(2));
    expect(requests[1]).toEqual({
      method: 'PUT',
      path: '/api/deals/20',
      body: {
        name: 'Fleet rollout Phase 2',
        organization_id: 1,
        main_contact_id: 10,
        stage: 'proposal',
        value_cents: 250000,
        probability: 50,
        close_date: '2026-12-20',
      },
    });

    failNext = true;
    await userEvent.click(screen.getByRole('button', { name: 'Save deal' }));
    expect(await screen.findByText('Value too high')).toBeInTheDocument();
  });

  it('ActivityForm submits create, edit, and shows 422 API error', async () => {
    const requests: { method: string; path: string; body: unknown }[] = [];
    let failNext = false;
    mockFetch((method, path, body) => {
      if ((method === 'POST' || method === 'PUT') && path.startsWith('/api/activities')) {
        requests.push({ method, path, body });
        if (failNext) {
          return {
            status: 422,
            body: { message: 'Description cannot be blank', field: 'description', errors: [] },
          };
        }
        return { body: { ...TIMELINE_ENTRIES[0], ...(body as object) } };
      }
      return {};
    });

    const onClose = vi.fn();
    const { rerender } = renderWithAppProviders(
      <ActivityForm open contactId={10} dealId={20} onClose={onClose} />,
    );
    await waitFor(() => expect(screen.getByLabelText('Date')).toHaveValue('2026-12-01'));
    await userEvent.selectOptions(screen.getByLabelText('Type'), 'call');
    await userEvent.type(screen.getByLabelText('Description'), 'Intro discovery call');
    await userEvent.type(screen.getByLabelText('Follow-up date'), '2026-12-10');
    await userEvent.click(screen.getByRole('button', { name: 'Save activity' }));

    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    expect(requests[0]).toEqual({
      method: 'POST',
      path: '/api/activities',
      body: {
        type: 'call',
        description: 'Intro discovery call',
        occurred_at: '2026-12-01',
        contact_id: 10,
        deal_id: 20,
        follow_up_date: '2026-12-10',
        done: false,
      },
    });

    const activityInitial = TIMELINE_ENTRIES[0] as TimelineEntry & {
      kind: 'activity';
      type: 'call';
    };
    rerender(
      <QueryClientProvider client={makeQueryClient()}>
        <ToastProvider>
          <MemoryRouter>
            <ActivityForm open initial={activityInitial} onClose={onClose} />
          </MemoryRouter>
        </ToastProvider>
      </QueryClientProvider>,
    );
    const desc = screen.getByLabelText('Description');
    await userEvent.clear(desc);
    await userEvent.type(desc, 'Pricing call updated');
    await userEvent.click(screen.getByRole('button', { name: 'Save activity' }));

    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(2));
    expect(requests[1]).toEqual({
      method: 'PUT',
      path: '/api/activities/31',
      body: {
        type: 'call',
        description: 'Pricing call updated',
        occurred_at: '2026-12-01T11:00:00',
        contact_id: 10,
        deal_id: 20,
        follow_up_date: '2026-12-05',
        done: false,
      },
    });

    failNext = true;
    await userEvent.click(screen.getByRole('button', { name: 'Save activity' }));
    expect(await screen.findByText('Description cannot be blank')).toBeInTheDocument();
  });
});
