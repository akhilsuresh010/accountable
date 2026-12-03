import { useDraggable } from '@dnd-kit/core';
import { X } from 'lucide-react';
import { Link } from 'react-router';
import type { Deal } from '../../api/types';
import { STAGE_COLORS } from '../../components/Badge';
import { formatDate, money } from '../../lib/format';

function ClosedDealRow({ deal, onOpen }: { deal: Deal; onOpen: (d: Deal) => void }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `deal-${deal.id}`,
    data: { type: 'deal', deal },
  });

  return (
    <div
      ref={setNodeRef}
      className="closed-item"
      style={{ opacity: isDragging ? 0.35 : 1 }}
      data-deal-id={deal.id}
      {...attributes}
      {...listeners}
    >
      <div className="top">
        <Link
          to={`/deals/${deal.id}`}
          style={{ fontWeight: 600 }}
          onClick={(e) => {
            e.stopPropagation();
            onOpen(deal);
          }}
        >
          {deal.name}
        </Link>
        <span className="mono" style={{ fontWeight: 600 }}>
          {money(deal.value_cents)}
        </span>
      </div>
      <div className="small muted">
        {deal.organization_name || 'No organization'}
        {deal.close_date ? ` · ${formatDate(deal.close_date)}` : ''}
      </div>
    </div>
  );
}

interface ClosedDealsPanelProps {
  stage: 'won' | 'lost';
  deals: Deal[];
  onClose: () => void;
  onOpenDeal: (d: Deal) => void;
}

export default function ClosedDealsPanel({
  stage,
  deals,
  onClose,
  onOpenDeal,
}: ClosedDealsPanelProps) {
  const label = stage === 'won' ? 'Won' : 'Lost';
  return (
    <aside className="closed-panel" aria-label={`${label} deals`}>
      <div className="cp-head">
        <span className="dot" style={{ background: STAGE_COLORS[stage] }} />
        <h2 style={{ fontSize: 16 }}>
          {label} deals <span className="muted mono small">· {deals.length}</span>
        </h2>
        <button
          type="button"
          className="icon-btn"
          style={{ marginLeft: 'auto' }}
          aria-label="Close panel"
          onClick={onClose}
        >
          <X size={16} aria-hidden="true" />
        </button>
      </div>
      <p className="small muted" style={{ margin: '0 0 12px' }}>
        Click a deal to open it, or drag it back onto an open column.
      </p>
      {deals.length === 0 ? (
        <p className="muted small">No {label.toLowerCase()} deals yet.</p>
      ) : (
        <div className="cp-list">
          {deals.map((d) => (
            <ClosedDealRow key={d.id} deal={d} onOpen={onOpenDeal} />
          ))}
        </div>
      )}
    </aside>
  );
}
