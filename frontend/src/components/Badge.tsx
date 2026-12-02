import { formatDate } from '../lib/format';
import type { StageKey, StatusKey } from '../api/types';

export const STAGE_LABELS: Record<StageKey, string> = {
  new: 'New',
  qualified: 'Qualified',
  proposal: 'Proposal',
  negotiation: 'Negotiation',
  won: 'Won',
  lost: 'Lost',
};

export const STAGE_COLORS: Record<StageKey, string> = {
  new: 'var(--cerulean)',
  qualified: 'var(--marigold)',
  proposal: 'var(--coral)',
  negotiation: 'var(--negotiation)',
  won: 'var(--sea-green)',
  lost: 'var(--raspberry)',
};

export const STATUS_LABELS: Record<StatusKey, string> = {
  lead: 'Lead',
  qualified: 'Qualified',
  customer: 'Customer',
};

export function StageBadge({ stage }: { stage: StageKey }) {
  return <span className={`badge badge-${stage}`}>{STAGE_LABELS[stage]}</span>;
}

export function StatusBadge({ status }: { status: StatusKey }) {
  const cls = status === 'qualified' ? 'badge-status-qualified' : `badge-${status}`;
  return <span className={`badge ${cls}`}>{STATUS_LABELS[status]}</span>;
}

export function CloseDate({ date, late }: { date: string | null | undefined; late?: boolean }) {
  if (!date) return <span className="muted">—</span>;
  if (late) {
    return (
      <span className="late-cell">
        <span className="mono late-date">{formatDate(date)}</span>
        <span className="badge badge-late">Late</span>
      </span>
    );
  }
  return <span className="mono">{formatDate(date)}</span>;
}
