import { cloneElement, isValidElement, type ReactElement, type ReactNode } from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import * as hooks from '../api/hooks';
import type { Dashboard as DashboardData, Task, TimelineEntry } from '../api/types';
import FollowUpsPanel from '../components/FollowUpsPanel';
import RecentActivityPanel from '../components/RecentActivityPanel';
import { ToastProvider } from '../components/Toast';
import Dashboard from './Dashboard';

vi.mock('recharts', async () => {
  const actual = await vi.importActual<typeof import('recharts')>('recharts');
  return {
    ...actual,
    ResponsiveContainer: ({ children }: { children: ReactNode }) => (
      <div style={{ width: 500, height: 240 }}>
        {isValidElement(children)
          ? cloneElement(children as ReactElement<{ width?: number; height?: number }>, {
              width: 500,
              height: 240,
            })
          : children}
      </div>
    ),
  };
});

const TODAY = '2026-12-01';

const overdueTask: Task = {
  kind: 'activity',
  id: 1,
  at: '2026-11-28T10:00:00',
  type: 'call',
  description: 'Call Priya about renewal',
  occurred_at: '2026-11-28T10:00:00',
  contact_id: 3,
  contact_name: 'Priya Shah',
  deal_id: null,
  deal_name: null,
  follow_up_date: '2026-11-28',
  done: false,
  task_status: 'overdue',
  status: 'overdue',
  from_stage: null,
  to_stage: null,
  created_by_name: 'Alex Rivera',
  updated_by_name: 'Alex Rivera',
  author_name: 'Alex Rivera',
};

const todayTask: Task = {
  kind: 'activity',
  id: 2,
  at: '2026-11-30T15:00:00',
  type: 'email',
  description: 'Send updated quote',
  occurred_at: '2026-11-30T15:00:00',
  contact_id: null,
  contact_name: null,
  deal_id: 9,
  deal_name: 'Fleet rollout',
  follow_up_date: '2026-12-01',
  done: false,
  task_status: 'today',
  status: 'today',
  from_stage: null,
  to_stage: null,
  created_by_name: 'Alex Rivera',
  updated_by_name: 'Alex Rivera',
  author_name: 'Alex Rivera',
};

const upcomingTask: Task = {
  kind: 'activity',
  id: 3,
  at: '2026-12-01T09:00:00',
  type: 'note',
  description: 'Review draft contract',
  occurred_at: '2026-12-01T09:00:00',
  contact_id: null,
  contact_name: null,
  deal_id: 12,
  deal_name: 'Acme expansion',
  follow_up_date: '2026-12-05',
  done: false,
  task_status: 'upcoming',
  status: 'upcoming',
  from_stage: null,
  to_stage: null,
  created_by_name: 'Alex Rivera',
  updated_by_name: 'Alex Rivera',
  author_name: 'Alex Rivera',
};

const recentEntries: TimelineEntry[] = [
  {
    kind: 'stage_change',
    id: 10,
    at: '2026-12-01T14:30:00',
    type: 'stage_change',
    description: 'Moved from Proposal to Negotiation',
    occurred_at: '2026-12-01T14:30:00',
    contact_id: null,
    contact_name: null,
    deal_id: 9,
    deal_name: 'Fleet rollout',
    follow_up_date: null,
    done: false,
    task_status: null,
    from_stage: 'proposal',
    to_stage: 'negotiation',
    created_by_name: 'Alex Rivera',
    updated_by_name: 'Alex Rivera',
    changed_by_name: 'Alex Rivera',
    author_name: 'Alex Rivera',
  },
  {
    kind: 'activity',
    id: 11,
    at: '2026-11-30T09:15:00',
    type: 'call',
    description: 'Discussed Q1 rollout',
    occurred_at: '2026-11-30T09:15:00',
    contact_id: 3,
    contact_name: 'Priya Shah',
    deal_id: null,
    deal_name: null,
    follow_up_date: null,
    done: false,
    task_status: null,
    from_stage: null,
    to_stage: null,
    created_by_name: 'Sam Lee',
    updated_by_name: 'Sam Lee',
    author_name: 'Sam Lee',
  },
];

const sampleDashboard: DashboardData = {
  today: TODAY,
  headline: {
    open_value_cents: 12_500_000,
    open_count: 4,
    expected_cents: 6_250_000,
    won_this_month_cents: 3_000_000,
    won_this_month_count: 2,
    won_today_count: 1,
    overdue_count: 1,
    due_now_count: 2,
    late_deal_count: 1,
  },
  months: [
    { month: '2026-10', revenue_cents: 1_000_000, deals_won: 1 },
    { month: '2026-11', revenue_cents: 2_000_000, deals_won: 2 },
    { month: '2026-12', revenue_cents: 3_000_000, deals_won: 2 },
  ],
  stages: [
    { stage: 'new', count: 1, value_cents: 2_500_000, expected_cents: 250_000 },
    { stage: 'proposal', count: 3, value_cents: 10_000_000, expected_cents: 5_000_000 },
  ],
  funnel: [
    { stage: 'new', value_cents: 12_500_000, count: 4 },
    { stage: 'proposal', value_cents: 10_000_000, count: 3 },
  ],
  recent: recentEntries,
  follow_ups: {
    due_now: [overdueTask, todayTask],
    coming_up: [upcomingTask],
  },
};

function renderWithProviders(ui: ReactNode) {
  return render(
    <MemoryRouter>
      <ToastProvider>{ui}</ToastProvider>
    </MemoryRouter>,
  );
}

function mockUseMarkDone(mutateAsync = vi.fn().mockResolvedValue({})) {
  vi.spyOn(hooks, 'useMarkDone').mockReturnValue({
    mutateAsync,
  } as unknown as ReturnType<typeof hooks.useMarkDone>);
  return mutateAsync;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('FollowUpsPanel', () => {
  it('toggles between Due now and Coming up, shows pills, and marks tasks done', async () => {
    const mutateAsync = mockUseMarkDone();
    renderWithProviders(
      <FollowUpsPanel dueNow={[overdueTask, todayTask]} comingUp={[upcomingTask]} today={TODAY} />,
    );

    const dueNowBtn = screen.getByRole('button', { name: /Due now/i });
    const comingUpBtn = screen.getByRole('button', { name: /Coming up/i });
    expect(dueNowBtn).toHaveAttribute('aria-pressed', 'true');
    expect(comingUpBtn).toHaveAttribute('aria-pressed', 'false');

    expect(screen.getByText('Call Priya about renewal')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Priya Shah' })).toHaveAttribute('href', '/contacts/3');
    expect(screen.getByText('3 days overdue')).toHaveClass('pill', 'overdue');

    expect(screen.getByText('Send updated quote')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Fleet rollout' })).toHaveAttribute('href', '/deals/9');
    expect(screen.getByText('Today')).toHaveClass('pill', 'today');

    await userEvent.click(comingUpBtn);
    expect(dueNowBtn).toHaveAttribute('aria-pressed', 'false');
    expect(comingUpBtn).toHaveAttribute('aria-pressed', 'true');
    expect(screen.queryByText('Call Priya about renewal')).not.toBeInTheDocument();
    expect(screen.getByText('Review draft contract')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Acme expansion' })).toHaveAttribute(
      'href',
      '/deals/12',
    );
    const upcomingPill = screen.getByText('5 Dec');
    expect(upcomingPill).toHaveClass('pill');
    expect(upcomingPill).not.toHaveClass('overdue', 'today');

    await userEvent.click(dueNowBtn);
    await userEvent.click(
      screen.getByRole('checkbox', { name: 'Mark Call Priya about renewal done' }),
    );

    expect(mutateAsync).toHaveBeenCalledWith({ id: 1, done: true });
    await waitFor(() => {
      expect(screen.getByText('Task marked done')).toBeInTheDocument();
    });
  });

  it('shows an error toast when marking a task done fails', async () => {
    mockUseMarkDone(vi.fn().mockRejectedValue(new Error('Network down')));
    renderWithProviders(<FollowUpsPanel dueNow={[overdueTask]} comingUp={[]} today={TODAY} />);

    await userEvent.click(
      screen.getByRole('checkbox', { name: 'Mark Call Priya about renewal done' }),
    );
    await waitFor(() => {
      expect(screen.getByText('Network down')).toBeInTheDocument();
    });
  });

  it('shows empty states for both Due now and Coming up views', async () => {
    mockUseMarkDone();
    renderWithProviders(<FollowUpsPanel dueNow={[]} comingUp={[]} today={TODAY} />);

    expect(screen.getByText('Nothing due right now.')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /Coming up/i }));
    expect(screen.getByText('Nothing coming up in the next 14 days.')).toBeInTheDocument();
  });
});

describe('RecentActivityPanel', () => {
  it('renders stage changes and activities with links and timestamps', () => {
    renderWithProviders(<RecentActivityPanel entries={recentEntries} today={TODAY} />);

    expect(screen.getByRole('heading', { name: 'Recent activity' })).toBeInTheDocument();
    expect(screen.getByText('Proposal')).toHaveClass('badge-proposal');
    expect(screen.getByText('Negotiation')).toHaveClass('badge-negotiation');
    expect(screen.getByRole('link', { name: 'Fleet rollout' })).toHaveAttribute('href', '/deals/9');
    expect(screen.getByText('Today 14:30')).toBeInTheDocument();

    expect(screen.getByText('Discussed Q1 rollout')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Priya Shah' })).toHaveAttribute('href', '/contacts/3');
    expect(screen.getByText('Yesterday 09:15')).toBeInTheDocument();
    expect(screen.getByText('Alex Rivera')).toBeInTheDocument();
    expect(screen.getByText('Sam Lee')).toBeInTheDocument();
  });

  it('renders the empty state when there is no recent activity', () => {
    renderWithProviders(<RecentActivityPanel entries={[]} today={TODAY} />);
    expect(screen.getByText('No recent activity yet.')).toBeInTheDocument();
  });
});

describe('Dashboard', () => {
  it('renders the loading skeleton while fetching', () => {
    vi.spyOn(hooks, 'useDashboard').mockReturnValue({
      data: undefined,
      isPending: true,
      isError: false,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof hooks.useDashboard>);

    renderWithProviders(<Dashboard />);
    expect(screen.getByLabelText('Loading')).toHaveAttribute('aria-busy', 'true');
  });

  it('renders the error state and retries on Try again click', async () => {
    const refetch = vi.fn();
    vi.spyOn(hooks, 'useDashboard').mockReturnValue({
      data: undefined,
      isPending: false,
      isError: true,
      error: new Error('Server unreachable'),
      refetch,
    } as unknown as ReturnType<typeof hooks.useDashboard>);

    renderWithProviders(<Dashboard />);
    expect(
      screen.getByText("Couldn't load dashboard. Check the app is running, then try again."),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it('renders hero figures, 12-month totals, and all child panels when loaded', () => {
    mockUseMarkDone();
    vi.spyOn(hooks, 'useDashboard').mockReturnValue({
      data: sampleDashboard,
      isPending: false,
      isError: false,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof hooks.useDashboard>);

    const { container } = renderWithProviders(<Dashboard />);

    expect(screen.getByRole('heading', { name: 'Dashboard' })).toBeInTheDocument();
    expect(screen.getByText('Tuesday, 1 December 2026')).toBeInTheDocument();
    expect(container.querySelector('.say')).toHaveTextContent(
      'One deal won today. Two follow-ups need you.',
    );

    expect(screen.getByText('$125,000')).toBeInTheDocument();
    expect(screen.getByText('4 open deals')).toBeInTheDocument();
    expect(screen.getByText('$62,500')).toBeInTheDocument();
    expect(screen.getByText('$30,000')).toBeInTheDocument();
    expect(screen.getByText('2 deals')).toBeInTheDocument();

    const overdueValue = container.querySelector('.hero-figs .v.alert');
    expect(overdueValue).toHaveTextContent('1');
    expect(screen.getByText('1 deal running late')).toBeInTheDocument();

    // 12-month totals: 1,000,000 + 2,000,000 + 3,000,000 = 6,000,000 cents ($60,000), 1 + 2 + 2 = 5 deals
    expect(container.querySelector('.hero-r .big')).toHaveTextContent('$60,000');
    expect(screen.getByText('won in the last 12 months')).toBeInTheDocument();
    expect(screen.getByText('5 deals')).toBeInTheDocument();

    // Child panels
    expect(screen.getByRole('img', { name: 'Revenue won by month' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Deals won by month' })).toBeInTheDocument();
    expect(screen.getAllByRole('heading', { name: 'Open pipeline' })).toHaveLength(1);
    expect(screen.getByRole('heading', { name: 'Sales funnel' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Follow-ups' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Recent activity' })).toBeInTheDocument();
  });

  it('does not apply alert class to overdue count when overdue_count is 0', () => {
    mockUseMarkDone();
    vi.spyOn(hooks, 'useDashboard').mockReturnValue({
      data: {
        ...sampleDashboard,
        headline: { ...sampleDashboard.headline, overdue_count: 0, late_deal_count: 0 },
      },
      isPending: false,
      isError: false,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof hooks.useDashboard>);

    const { container } = renderWithProviders(<Dashboard />);
    expect(container.querySelector('.hero-figs .v.alert')).not.toBeInTheDocument();
    expect(screen.getByText('0 deals running late')).toBeInTheDocument();
  });
});
