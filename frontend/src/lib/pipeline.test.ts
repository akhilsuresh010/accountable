import type { Deal } from '../api/types';
import { applyDealMove, dealsInStage, matchesDealFilter, summarizePipeline } from './pipeline';

const makeDeal = (overrides: Partial<Deal>): Deal => ({
  id: 1,
  name: 'Deal',
  organization_id: 1,
  organization_name: 'Northwind Traders',
  main_contact_id: 1,
  main_contact_name: 'Priya Shah',
  stage: 'new',
  value_cents: 100_000,
  probability: 10,
  close_date: '2026-12-20',
  position: 1,
  expected_value_cents: 10_000,
  is_late: false,
  created_by_name: 'Sample data',
  updated_by_name: 'Sample data',
  ...overrides,
});

describe('pipeline calculations (R-PIPE-5, R-PIPE-6, R-PIPE-8)', () => {
  it('updates column and board totals after moving between columns, within a column, and on rollback', () => {
    const initial: Deal[] = [
      makeDeal({
        id: 1,
        name: 'Alpha',
        stage: 'new',
        value_cents: 100_000,
        probability: 10,
        position: 1,
      }),
      makeDeal({
        id: 2,
        name: 'Beta',
        stage: 'new',
        value_cents: 200_000,
        probability: 10,
        position: 2,
      }),
      makeDeal({
        id: 3,
        name: 'Gamma',
        stage: 'proposal',
        value_cents: 300_000,
        probability: 50,
        position: 1,
      }),
      makeDeal({
        id: 4,
        name: 'Closed',
        stage: 'won',
        value_cents: 500_000,
        probability: 100,
        position: 1,
      }),
    ];

    const s0 = summarizePipeline(initial);
    expect(s0.openCount).toBe(3);
    expect(s0.openValueCents).toBe(600_000);
    expect(s0.openExpectedCents).toBe(180_000); // 10k + 20k + 150k
    expect(s0.byStage.new).toEqual({ count: 2, valueCents: 300_000, expectedCents: 30_000 });
    expect(s0.byStage.proposal).toEqual({ count: 1, valueCents: 300_000, expectedCents: 150_000 });

    // Move Deal 1 from new to proposal (prob becomes 50%)
    const movedBetween = applyDealMove(initial, 1, 'proposal', 3, null);
    const s1 = summarizePipeline(movedBetween);
    expect(s1.openCount).toBe(3);
    expect(s1.openValueCents).toBe(600_000);
    expect(s1.openExpectedCents).toBe(220_000); // 20k + (300k+100k)*50% = 220k
    expect(s1.byStage.new).toEqual({ count: 1, valueCents: 200_000, expectedCents: 20_000 });
    expect(s1.byStage.proposal).toEqual({ count: 2, valueCents: 400_000, expectedCents: 200_000 });
    expect(dealsInStage(movedBetween, 'proposal').map((d) => d.id)).toEqual([3, 1]);

    // Move within column (Deal 2 above Deal 1 if both in proposal, or Deal 1 above Deal 3)
    const movedWithin = applyDealMove(movedBetween, 1, 'proposal', null, 3);
    expect(dealsInStage(movedWithin, 'proposal').map((d) => d.id)).toEqual([1, 3]);
    expect(summarizePipeline(movedWithin)).toEqual(s1);

    // Rollback restores original summary
    expect(summarizePipeline(initial)).toEqual(s0);
  });

  it('matches card filter against deal name, organization, and main contact', () => {
    const d = makeDeal({
      name: 'Warehouse sensor',
      organization_name: 'Brightline',
      main_contact_name: 'Dan Okafor',
    });
    expect(matchesDealFilter(d, '')).toBe(true);
    expect(matchesDealFilter(d, 'sensor')).toBe(true);
    expect(matchesDealFilter(d, 'BRIGHT')).toBe(true);
    expect(matchesDealFilter(d, 'okafor')).toBe(true);
    expect(matchesDealFilter(d, 'missing')).toBe(false);
  });
});
