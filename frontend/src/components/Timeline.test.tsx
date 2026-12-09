import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import type { TimelineEntry } from '../api/types';
import Timeline from './Timeline';

const entries: TimelineEntry[] = [
  {
    kind: 'stage_change',
    id: 2,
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
    id: 1,
    at: '2026-12-01T09:15:00',
    type: 'call',
    description: 'Discussed pricing',
    occurred_at: '2026-12-01T09:15:00',
    contact_id: 3,
    contact_name: 'Priya Shah',
    deal_id: null,
    deal_name: null,
    follow_up_date: '2026-11-28',
    done: false,
    task_status: 'overdue',
    from_stage: null,
    to_stage: null,
    created_by_name: 'Priya Patel',
    updated_by_name: 'Priya Patel',
    author_name: 'Priya Patel',
  },
];

describe('Timeline (R-REC-4, R-ACT-2, R-ACT-4)', () => {
  it('renders stage changes with badges, deal links, and overdue tasks', () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    qc.setQueryData(['meta'], {
      stages: [],
      statuses: [],
      activity_types: [],
      today: '2026-12-01',
    });
    render(
      <QueryClientProvider client={qc}>
        <MemoryRouter>
          <Timeline entries={entries} contactId={3} showDeal />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    expect(screen.getByText('Today')).toBeInTheDocument();
    expect(screen.getByText('Proposal')).toHaveClass('badge-proposal');
    expect(screen.getByText('Negotiation')).toHaveClass('badge-negotiation');
    expect(screen.getByRole('link', { name: 'Fleet rollout' })).toHaveAttribute('href', '/deals/9');
    expect(screen.getByText('3 days overdue')).toHaveClass('pill', 'overdue');
    expect(screen.getByRole('button', { name: 'Mark done' })).toBeInTheDocument();
    expect(screen.getByText('Alex Rivera')).toBeInTheDocument();
    expect(screen.getByText('Priya Patel')).toBeInTheDocument();
  });
});
