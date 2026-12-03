import { useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import {
  closestCorners,
  DndContext,
  DragOverlay,
  PointerSensor,
  pointerWithin,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { arrayMove } from '@dnd-kit/sortable';
import { useQueryClient } from '@tanstack/react-query';
import { Filter, Plus } from 'lucide-react';
import { moveDeal, useDeals, useMeta } from '../api/hooks';
import type { Deal, StageKey } from '../api/types';
import { STAGE_COLORS, STAGE_LABELS } from '../components/Badge';
import QueryState from '../components/QueryState';
import { useToast } from '../components/Toast';
import DealForm from '../components/forms/DealForm';
import { money } from '../lib/format';
import {
  applyDealMove,
  CLOSED_STAGES,
  dealsInStage,
  matchesDealFilter,
  OPEN_STAGES,
  summarizePipeline,
} from '../lib/pipeline';
import ClosedDealsPanel from './pipeline/ClosedDealsPanel';
import { DealCardBody } from './pipeline/DealCard';
import FoldedColumn from './pipeline/FoldedColumn';
import PipelineColumn from './pipeline/PipelineColumn';

function parseDealId(id: string | number): number | null {
  const s = String(id);
  return s.startsWith('deal-') ? Number(s.slice(5)) : null;
}

function parseColumnStage(id: string | number): StageKey | null {
  const s = String(id);
  return s.startsWith('col-') ? (s.slice(4) as StageKey) : null;
}

function resolveOverStage(overId: string | number, deals: Deal[]): StageKey | null {
  const col = parseColumnStage(overId);
  if (col) return col;
  const dId = parseDealId(overId);
  if (dId !== null) return deals.find((d) => d.id === dId)?.stage ?? null;
  return null;
}

function neighborsOf(
  deals: Deal[],
  dealId: number,
): { beforeId: number | null; afterId: number | null } {
  const idx = deals.findIndex((d) => d.id === dealId);
  if (idx === -1) return { beforeId: null, afterId: null };
  return {
    beforeId: idx > 0 ? deals[idx - 1]!.id : null,
    afterId: idx < deals.length - 1 ? deals[idx + 1]!.id : null,
  };
}

function reorderOpenColumn(
  current: Deal[],
  targetStage: StageKey,
  movingId: number,
  overId: string | number,
): Deal[] {
  const colDeals = dealsInStage(current, targetStage);
  const overDealId = parseDealId(overId);

  if (!colDeals.some((d) => d.id === movingId)) {
    const others = colDeals.filter((d) => d.id !== movingId);
    const moving = current.find((d) => d.id === movingId)!;
    const idx = overDealId !== null ? others.findIndex((d) => d.id === overDealId) : -1;
    return idx === -1
      ? [...others, moving]
      : [...others.slice(0, idx), moving, ...others.slice(idx)];
  }

  if (overDealId !== null && overDealId !== movingId) {
    const oldIndex = colDeals.findIndex((d) => d.id === movingId);
    const newIndex = colDeals.findIndex((d) => d.id === overDealId);
    if (oldIndex !== -1 && newIndex !== -1 && oldIndex !== newIndex) {
      return arrayMove(colDeals, oldIndex, newIndex);
    }
  }

  return colDeals;
}

function resolveDropPlacement(
  snapshot: Deal[],
  current: Deal[],
  movingId: number,
  targetStage: StageKey,
  overId: string | number,
): { beforeId: number | null; afterId: number | null } {
  if (CLOSED_STAGES.includes(targetStage)) {
    const targetDeals = dealsInStage(snapshot, targetStage).filter((d) => d.id !== movingId);
    return { beforeId: null, afterId: targetDeals[0]?.id ?? null };
  }
  const colDeals = reorderOpenColumn(current, targetStage, movingId, overId);
  return neighborsOf(colDeals, movingId);
}

function isSamePlacement(
  snapshot: Deal[],
  original: Deal,
  targetStage: StageKey,
  beforeId: number | null,
  afterId: number | null,
): boolean {
  if (original.stage !== targetStage) return false;
  const origNeighbors = neighborsOf(dealsInStage(snapshot, original.stage), original.id);
  return origNeighbors.beforeId === beforeId && origNeighbors.afterId === afterId;
}

const collisionDetection: CollisionDetection = (args) => {
  const pointerCollisions = pointerWithin(args);
  return pointerCollisions.length > 0 ? pointerCollisions : closestCorners(args);
};

function PipelineSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading">
      <div className="panel" style={{ padding: 20, marginBottom: 20 }}>
        <div className="skeleton" style={{ height: 48 }} />
      </div>
      <div className="board">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="panel panel-pad">
            <div className="skeleton" style={{ height: 320 }} />
          </div>
        ))}
        <div className="skeleton" style={{ height: 600 }} />
        <div className="skeleton" style={{ height: 600 }} />
      </div>
    </div>
  );
}

export default function Pipeline() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const toast = useToast();
  const dealsQuery = useDeals();
  const metaQuery = useMeta();

  const [filter, setFilter] = useState('');
  const [addStage, setAddStage] = useState<StageKey | null>(null);
  const [closedPanel, setClosedPanel] = useState<'won' | 'lost' | null>(null);

  const [liveDeals, setLiveDeals] = useState<Deal[] | null>(null);
  const [activeId, setActiveId] = useState<number | null>(null);
  const snapshotRef = useRef<Deal[]>([]);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  const stageName = (key: StageKey) =>
    metaQuery.data?.stages.find((s) => s.key === key)?.name ?? STAGE_LABELS[key];

  const baseDeals = dealsQuery.data ?? [];
  const boardDeals = liveDeals ?? baseDeals;
  const activeDeal = useMemo(
    () => (activeId !== null ? (boardDeals.find((d) => d.id === activeId) ?? null) : null),
    [activeId, boardDeals],
  );

  function handleDragStart(event: DragStartEvent) {
    const id = parseDealId(event.active.id);
    if (id === null) return;
    snapshotRef.current = baseDeals;
    setLiveDeals(baseDeals);
    setActiveId(id);
  }

  function handleDragOver(event: DragOverEvent) {
    const { active, over } = event;
    if (!over) return;
    const movingId = parseDealId(active.id);
    if (movingId === null) return;

    setLiveDeals((prev) => {
      const current = prev ?? snapshotRef.current;
      const moving = current.find((d) => d.id === movingId);
      if (!moving || CLOSED_STAGES.includes(moving.stage)) return current;

      const overStage = resolveOverStage(over.id, current);
      if (!overStage || !OPEN_STAGES.includes(overStage) || moving.stage === overStage) {
        return current;
      }

      const targetDeals = dealsInStage(current, overStage);
      const overDealId = parseDealId(over.id);
      let beforeId: number | null = targetDeals[targetDeals.length - 1]?.id ?? null;
      let afterId: number | null = null;
      if (overDealId !== null) {
        const idx = targetDeals.findIndex((d) => d.id === overDealId);
        if (idx !== -1) {
          beforeId = idx > 0 ? targetDeals[idx - 1]!.id : null;
          afterId = targetDeals[idx]!.id;
        }
      }
      return applyDealMove(current, movingId, overStage, beforeId, afterId);
    });
  }

  async function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    const movingId = parseDealId(active.id);
    const snapshot = snapshotRef.current;
    const current = liveDeals ?? snapshot;
    setActiveId(null);

    if (movingId === null || !over) {
      setLiveDeals(null);
      return;
    }

    const targetStage = resolveOverStage(over.id, current);
    const original = snapshot.find((d) => d.id === movingId);
    if (!targetStage || !original) {
      setLiveDeals(null);
      return;
    }

    const { beforeId, afterId } = resolveDropPlacement(
      snapshot,
      current,
      movingId,
      targetStage,
      over.id,
    );
    if (isSamePlacement(snapshot, original, targetStage, beforeId, afterId)) {
      setLiveDeals(null);
      return;
    }

    const nextDeals = applyDealMove(snapshot, movingId, targetStage, beforeId, afterId);
    setLiveDeals(nextDeals);
    if (CLOSED_STAGES.includes(original.stage) && OPEN_STAGES.includes(targetStage)) {
      setClosedPanel(null);
    }

    try {
      const updated = await moveDeal(movingId, {
        stage: targetStage,
        before_id: beforeId,
        after_id: afterId,
      });
      qc.setQueryData<Deal[]>(['deals'], (prev) =>
        prev ? nextDeals.map((d) => (d.id === updated.id ? updated : d)) : [updated],
      );
      setLiveDeals(null);
      await qc.invalidateQueries();
    } catch {
      setLiveDeals(null);
      toast("Couldn't move deal. It was returned to its previous spot.", 'error');
    }
  }

  function handleDragCancel() {
    setActiveId(null);
    setLiveDeals(null);
  }

  return (
    <>
      <div className="page-head">
        <h1>Pipeline</h1>
        <div className="tools">
          <div className="search-box on-page">
            <Filter size={16} aria-hidden="true" />
            <input
              type="search"
              className="input"
              aria-label="Filter cards"
              placeholder="Filter cards"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            />
          </div>
          <button type="button" className="btn btn-primary" onClick={() => setAddStage('new')}>
            <Plus size={16} aria-hidden="true" />
            Add deal
          </button>
        </div>
      </div>

      <QueryState query={dealsQuery} what="pipeline" skeleton={<PipelineSkeleton />}>
        {() => {
          const summary = summarizePipeline(boardDeals);
          const openTotal = summary.openValueCents;
          return (
            <>
              <section className="panel summary" aria-label="Pipeline summary">
                <div className="sm">
                  <div className="l">Open value · {summary.openCount} deals</div>
                  <div className="v mono">{money(summary.openValueCents)}</div>
                </div>
                <div className="sm">
                  <div className="l">Expected revenue</div>
                  <div className="v mono">{money(summary.openExpectedCents)}</div>
                </div>
                <div>
                  <div className="bar">
                    {OPEN_STAGES.map((stage) => {
                      const v = summary.byStage[stage].valueCents;
                      if (v <= 0) return null;
                      return (
                        <div
                          key={stage}
                          style={{ flex: v, background: STAGE_COLORS[stage] }}
                          title={`${stageName(stage)}: ${money(v)}`}
                        />
                      );
                    })}
                  </div>
                  <div className="bar-lbl">
                    {OPEN_STAGES.map((stage) => {
                      const v = summary.byStage[stage].valueCents;
                      if (v <= 0 || openTotal <= 0) return null;
                      const pct = Math.round((v / openTotal) * 100);
                      return (
                        <span key={stage} style={{ flex: v }}>
                          {stageName(stage)} {pct}%
                        </span>
                      );
                    })}
                  </div>
                </div>
              </section>

              <DndContext
                sensors={sensors}
                collisionDetection={collisionDetection}
                onDragStart={handleDragStart}
                onDragOver={handleDragOver}
                onDragEnd={handleDragEnd}
                onDragCancel={handleDragCancel}
              >
                <div className="board-wrap">
                  <div className="board">
                    {OPEN_STAGES.map((stage) => {
                      const colDeals = dealsInStage(boardDeals, stage).filter((d) =>
                        matchesDealFilter(d, filter),
                      );
                      return (
                        <PipelineColumn
                          key={stage}
                          stage={stage}
                          label={stageName(stage)}
                          deals={colDeals}
                          summary={summary.byStage[stage]}
                          maxValueCents={summary.maxOpenStageValue}
                          onAdd={(s) => setAddStage(s)}
                          onOpen={(d) => navigate(`/deals/${d.id}`)}
                        />
                      );
                    })}
                    {(['won', 'lost'] as const).map((stage) => (
                      <FoldedColumn
                        key={stage}
                        stage={stage}
                        label={stageName(stage)}
                        summary={summary.byStage[stage]}
                        open={closedPanel === stage}
                        onToggle={(s) => setClosedPanel((cur) => (cur === s ? null : s))}
                      />
                    ))}
                  </div>

                  {closedPanel ? (
                    <ClosedDealsPanel
                      stage={closedPanel}
                      deals={dealsInStage(boardDeals, closedPanel).filter((d) =>
                        matchesDealFilter(d, filter),
                      )}
                      onClose={() => setClosedPanel(null)}
                      onOpenDeal={(d) => navigate(`/deals/${d.id}`)}
                    />
                  ) : null}
                </div>

                <DragOverlay>
                  {activeDeal ? (
                    <article className="dc drag-overlay">
                      <DealCardBody deal={activeDeal} overlay />
                    </article>
                  ) : null}
                </DragOverlay>
              </DndContext>
            </>
          );
        }}
      </QueryState>

      <DealForm
        open={addStage !== null}
        initialStage={addStage ?? 'new'}
        onClose={() => setAddStage(null)}
      />
    </>
  );
}
