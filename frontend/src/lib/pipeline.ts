import type { Deal, StageKey } from '../api/types';

export const OPEN_STAGES: StageKey[] = ['new', 'qualified', 'proposal', 'negotiation'];
export const CLOSED_STAGES: StageKey[] = ['won', 'lost'];
export const ALL_STAGES: StageKey[] = [
  'new',
  'qualified',
  'proposal',
  'negotiation',
  'won',
  'lost',
];

export const DEFAULT_PROBABILITIES: Record<StageKey, number> = {
  new: 10,
  qualified: 25,
  proposal: 50,
  negotiation: 75,
  won: 100,
  lost: 0,
};

export function expectedCents(valueCentsTimesProbability: number): number {
  return Math.floor((valueCentsTimesProbability + 50) / 100);
}

export interface StageSummary {
  count: number;
  valueCents: number;
  expectedCents: number;
}

export interface PipelineSummary {
  openCount: number;
  openValueCents: number;
  openExpectedCents: number;
  maxOpenStageValue: number;
  byStage: Record<StageKey, StageSummary>;
}

export function summarizePipeline(deals: Deal[]): PipelineSummary {
  const byStage: Record<StageKey, StageSummary> = {
    new: { count: 0, valueCents: 0, expectedCents: 0 },
    qualified: { count: 0, valueCents: 0, expectedCents: 0 },
    proposal: { count: 0, valueCents: 0, expectedCents: 0 },
    negotiation: { count: 0, valueCents: 0, expectedCents: 0 },
    won: { count: 0, valueCents: 0, expectedCents: 0 },
    lost: { count: 0, valueCents: 0, expectedCents: 0 },
  };
  const weightedByStage: Record<StageKey, number> = {
    new: 0,
    qualified: 0,
    proposal: 0,
    negotiation: 0,
    won: 0,
    lost: 0,
  };

  for (const deal of deals) {
    const s = byStage[deal.stage];
    s.count += 1;
    s.valueCents += deal.value_cents;
    weightedByStage[deal.stage] += deal.value_cents * deal.probability;
  }

  let openCount = 0;
  let openValueCents = 0;
  let openWeighted = 0;
  let maxOpenStageValue = 0;

  for (const stage of ALL_STAGES) {
    byStage[stage].expectedCents = expectedCents(weightedByStage[stage]);
    if (OPEN_STAGES.includes(stage)) {
      openCount += byStage[stage].count;
      openValueCents += byStage[stage].valueCents;
      openWeighted += weightedByStage[stage];
      if (byStage[stage].valueCents > maxOpenStageValue) {
        maxOpenStageValue = byStage[stage].valueCents;
      }
    }
  }

  return {
    openCount,
    openValueCents,
    openExpectedCents: expectedCents(openWeighted),
    maxOpenStageValue,
    byStage,
  };
}

export function matchesDealFilter(deal: Deal, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return (
    deal.name.toLowerCase().includes(q) ||
    (deal.organization_name ?? '').toLowerCase().includes(q) ||
    (deal.main_contact_name ?? '').toLowerCase().includes(q)
  );
}

export function dealsInStage(deals: Deal[], stage: StageKey): Deal[] {
  return deals
    .filter((d) => d.stage === stage)
    .sort((a, b) => a.position - b.position || a.id - b.id);
}

export function neighboursForIndex(
  targetColumnDeals: Deal[],
  insertIndex: number,
): { before_id: number | null; after_id: number | null } {
  const clamped = Math.max(0, Math.min(insertIndex, targetColumnDeals.length));
  const before = clamped > 0 ? targetColumnDeals[clamped - 1]! : null;
  const after = clamped < targetColumnDeals.length ? targetColumnDeals[clamped]! : null;
  return {
    before_id: before ? before.id : null,
    after_id: after ? after.id : null,
  };
}

export function applyDealMove(
  deals: Deal[],
  dealId: number,
  targetStage: StageKey,
  beforeId: number | null,
  afterId: number | null,
): Deal[] {
  const moving = deals.find((d) => d.id === dealId);
  if (!moving) return deals;

  const othersInTarget = deals
    .filter((d) => d.stage === targetStage && d.id !== dealId)
    .sort((a, b) => a.position - b.position || a.id - b.id);

  const beforeDeal =
    beforeId !== null ? (othersInTarget.find((d) => d.id === beforeId) ?? null) : null;
  const afterDeal =
    afterId !== null ? (othersInTarget.find((d) => d.id === afterId) ?? null) : null;

  let newPos = 1;
  if (!beforeDeal && !afterDeal) newPos = 1;
  else if (!beforeDeal && afterDeal) newPos = afterDeal.position - 1;
  else if (beforeDeal && !afterDeal) newPos = beforeDeal.position + 1;
  else if (beforeDeal && afterDeal) newPos = (beforeDeal.position + afterDeal.position) / 2;

  const stageChanged = moving.stage !== targetStage;
  const nextProb = stageChanged ? DEFAULT_PROBABILITIES[targetStage] : moving.probability;
  const updated: Deal = {
    ...moving,
    stage: targetStage,
    probability: nextProb,
    expected_value_cents: expectedCents(moving.value_cents * nextProb),
    position: newPos,
  };

  return deals.map((d) => (d.id === dealId ? updated : d));
}
