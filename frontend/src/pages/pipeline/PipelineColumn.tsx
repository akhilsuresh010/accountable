import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { Plus } from 'lucide-react';
import type { Deal, StageKey } from '../../api/types';
import { STAGE_COLORS } from '../../components/Badge';
import { money } from '../../lib/format';
import type { StageSummary } from '../../lib/pipeline';
import DealCard from './DealCard';

interface PipelineColumnProps {
  stage: StageKey;
  label: string;
  deals: Deal[];
  summary: StageSummary;
  maxValueCents: number;
  onAdd: (stage: StageKey) => void;
  onOpen: (deal: Deal) => void;
}

export default function PipelineColumn({
  stage,
  label,
  deals,
  summary,
  maxValueCents,
  onAdd,
  onOpen,
}: PipelineColumnProps) {
  const { setNodeRef, isOver } = useDroppable({
    id: `col-${stage}`,
    data: { type: 'column', stage },
  });

  const pct = maxValueCents > 0 ? Math.round((summary.valueCents / maxValueCents) * 100) : 0;

  return (
    <section aria-label={label} data-stage={stage}>
      <div className="chead">
        <div className="r1">
          <span className="dot" style={{ background: STAGE_COLORS[stage] }} />
          <span>{label}</span>
          <span className="n">{summary.count}</span>
          <button
            type="button"
            aria-label={`Add deal in ${label}`}
            title={`Add deal in ${label}`}
            onClick={() => onAdd(stage)}
          >
            <Plus size={14} aria-hidden="true" />
          </button>
        </div>
        <div className="r2">
          <span>
            Value <b>{money(summary.valueCents)}</b>
          </span>
          <span>
            Expected <b>{money(summary.expectedCents)}</b>
          </span>
        </div>
        <div className="meter">
          <div style={{ width: `${pct}%`, background: STAGE_COLORS[stage] }} />
        </div>
      </div>

      <SortableContext
        items={deals.map((d) => `deal-${d.id}`)}
        strategy={verticalListSortingStrategy}
      >
        <div
          ref={setNodeRef}
          className={`cards ${isOver ? 'over' : ''}`}
          data-droppable-stage={stage}
        >
          {deals.map((d) => (
            <DealCard key={d.id} deal={d} onOpen={onOpen} />
          ))}
        </div>
      </SortableContext>
    </section>
  );
}
