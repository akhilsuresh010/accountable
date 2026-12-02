import { useDroppable } from '@dnd-kit/core';
import type { StageKey } from '../../api/types';
import { STAGE_COLORS } from '../../components/Badge';
import { money } from '../../lib/format';
import type { StageSummary } from '../../lib/pipeline';

interface FoldedColumnProps {
  stage: 'won' | 'lost';
  label: string;
  summary: StageSummary;
  open: boolean;
  onToggle: (stage: 'won' | 'lost') => void;
}

export default function FoldedColumn({ stage, label, summary, open, onToggle }: FoldedColumnProps) {
  const { setNodeRef, isOver } = useDroppable({
    id: `col-${stage}`,
    data: { type: 'column', stage: stage as StageKey },
  });

  const overClass = isOver ? (stage === 'won' ? 'over-won' : 'over-lost') : '';

  return (
    <button
      ref={setNodeRef}
      type="button"
      className={`fold ${overClass}`}
      data-stage={stage}
      data-droppable-stage={stage}
      aria-label={`${label} (${summary.count})`}
      aria-expanded={open}
      title={`Drop a card here to mark it ${label}, or click to view ${label.toLowerCase()} deals`}
      onClick={() => onToggle(stage)}
    >
      <span className="dot" style={{ background: STAGE_COLORS[stage], width: 10, height: 10 }} />
      <span className="cnt">{summary.count}</span>
      <span className="vt">
        {label} <span className="mono">{money(summary.valueCents)}</span>
      </span>
      <span className="hint">Drop to mark {label.toLowerCase()}</span>
    </button>
  );
}
