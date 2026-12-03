import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Calendar } from 'lucide-react';
import type { Deal } from '../../api/types';
import { initials, money, shortDate } from '../../lib/format';

const AVATAR_COLORS = ['#FFC145', '#F78C6B', '#06D6A0', '#9FD3E6'];

function avatarColor(name: string): string {
  return AVATAR_COLORS[name.length % AVATAR_COLORS.length]!;
}

interface DealCardBodyProps {
  deal: Deal;
  overlay?: boolean;
}

export function DealCardBody({ deal, overlay = false }: DealCardBodyProps) {
  const whoParts = [deal.main_contact_name, deal.organization_name].filter(Boolean).join(' · ');
  return (
    <>
      <div className="t1">
        <div className="nm">{deal.name}</div>
        {deal.is_late ? <span className="badge badge-late">Late</span> : null}
      </div>
      <div className="val mono">{money(deal.value_cents)}</div>
      {whoParts ? (
        <div className="who">
          {deal.main_contact_name ? (
            <span className="ini" style={{ background: avatarColor(deal.main_contact_name) }}>
              {initials(deal.main_contact_name)}
            </span>
          ) : null}
          <span>{whoParts}</span>
        </div>
      ) : null}
      <div className="ft">
        <span className="prob">
          <span className="tr">
            <span style={{ width: `${deal.probability}%` }} />
          </span>
          <span className="mono">{deal.probability}%</span>
        </span>
        {deal.close_date ? (
          <span className={deal.is_late ? 'late mono' : 'dt mono'}>
            <Calendar size={12} aria-hidden="true" />
            {shortDate(deal.close_date)}
          </span>
        ) : null}
      </div>
      {overlay ? null : null}
    </>
  );
}

interface DealCardProps {
  deal: Deal;
  onOpen: (deal: Deal) => void;
}

export default function DealCard({ deal, onOpen }: DealCardProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: `deal-${deal.id}`,
    data: { type: 'deal', deal },
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`dc ${isDragging ? 'dragging' : ''}`}
      data-deal-id={deal.id}
      {...attributes}
      {...listeners}
      role="button"
      tabIndex={0}
      onClick={() => onOpen(deal)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' && e.target === e.currentTarget) {
          e.preventDefault();
          onOpen(deal);
        }
      }}
    >
      <DealCardBody deal={deal} />
    </div>
  );
}
