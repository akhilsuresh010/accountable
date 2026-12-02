import { render, screen } from '@testing-library/react';
import { CloseDate, StageBadge, StatusBadge } from './Badge';

describe('badges (R-TBL-8, R-PIPE-2)', () => {
  it('stage badges use their stage colours', () => {
    render(
      <>
        <StageBadge stage="new" />
        <StageBadge stage="won" />
        <StageBadge stage="lost" />
        <StageBadge stage="negotiation" />
      </>,
    );
    expect(screen.getByText('New')).toHaveClass('badge', 'badge-new');
    expect(screen.getByText('Won')).toHaveClass('badge-won');
    expect(screen.getByText('Lost')).toHaveClass('badge-lost');
    expect(screen.getByText('Negotiation')).toHaveClass('badge-negotiation');
  });

  it('status badges: Lead marigold, Qualified cerulean, Customer sea green', () => {
    render(
      <>
        <StatusBadge status="lead" />
        <StatusBadge status="qualified" />
        <StatusBadge status="customer" />
      </>,
    );
    expect(screen.getByText('Lead')).toHaveClass('badge-lead');
    expect(screen.getByText('Qualified')).toHaveClass('badge-status-qualified');
    expect(screen.getByText('Customer')).toHaveClass('badge-customer');
  });

  it('a late close date is Raspberry with a Late badge', () => {
    render(<CloseDate date="2026-11-20" late />);
    expect(screen.getByText('Late')).toHaveClass('badge-late');
    expect(screen.getByText('20 Nov 2026')).toHaveClass('late-date');
  });

  it('an on-time close date is plain', () => {
    render(<CloseDate date="2026-12-20" late={false} />);
    expect(screen.queryByText('Late')).not.toBeInTheDocument();
    expect(screen.getByText('20 Dec 2026')).not.toHaveClass('late-date');
  });
});
