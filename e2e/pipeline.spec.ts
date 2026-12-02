import { expect, type Locator, type Page } from '@playwright/test';
import { allowConsoleErrors, test as fxTest } from './fixtures';

async function dragBetween(page: Page, source: Locator, target: Locator) {
  await source.scrollIntoViewIfNeeded();
  await target.scrollIntoViewIfNeeded();
  const sBox = await source.boundingBox();
  const tBox = await target.boundingBox();
  if (!sBox || !tBox) throw new Error('Missing bounding box for drag');
  const sx = sBox.x + sBox.width / 2;
  const sy = sBox.y + sBox.height / 2;
  const tx = tBox.x + tBox.width / 2;
  const ty = tBox.y + tBox.height / 2;
  await page.mouse.move(sx, sy);
  await page.mouse.down();
  await page.mouse.move(sx + 8, sy + 8, { steps: 4 });
  await page.mouse.move(tx, ty, { steps: 16 });
  await page.waitForTimeout(80);
  await page.mouse.up();
}

fxTest('pipeline layout, add in column, filter, and drag between/within columns (R-PIPE-1 to R-PIPE-8, R-DATA-6, R-ACT-4)', async ({ page }) => {
  await page.goto('/pipeline');

  // Column order: 4 open + Won + Lost
  const stageOrder = await page.locator('[data-stage]').evaluateAll((els) => els.map((e) => e.getAttribute('data-stage')));
  expect(stageOrder).toEqual(['new', 'qualified', 'proposal', 'negotiation', 'won', 'lost']);

  // Late cards stand out
  await expect(page.locator('.dc .badge-late').first()).toBeVisible();

  // Add deal in Qualified column -> appears at top
  await page.getByRole('button', { name: 'Add deal in Qualified' }).click();
  await page.getByLabel('Name').fill('Top Qualified Deal');
  await page.getByLabel('Value').fill('50000');
  await page.getByRole('button', { name: 'Save deal' }).click();
  await expect(page.getByText('Deal saved')).toBeVisible();
  const qualifiedCol = page.locator('[data-droppable-stage="qualified"]');
  await expect(qualifiedCol.locator('.dc').first()).toContainText('Top Qualified Deal');

  // Filter hides non-matching cards while summary open value stays the same
  const summaryTextBefore = await page.getByLabel('Pipeline summary').textContent();
  await page.getByRole('searchbox', { name: 'Filter cards' }).fill('Top Qualified');
  await expect(page.locator('.dc')).toHaveCount(1);
  expect(await page.getByLabel('Pipeline summary').textContent()).toEqual(summaryTextBefore);
  await page.getByRole('searchbox', { name: 'Filter cards' }).clear();

  // Drag Top Qualified Deal from Qualified to Proposal
  const card = qualifiedCol.locator('.dc', { hasText: 'Top Qualified Deal' });
  const proposalCol = page.locator('[data-droppable-stage="proposal"]');
  const proposalTarget = proposalCol.locator('.dc').first();
  const movePromise = page.waitForResponse((r) => r.url().includes('/move') && r.request().method() === 'POST');
  await dragBetween(page, card, proposalTarget);
  const moveRes = await movePromise;
  expect(moveRes.ok()).toBeTruthy();

  // Survives refresh with new probability (50%)
  await page.reload();
  const movedCard = page.locator('[data-droppable-stage="proposal"] .dc', { hasText: 'Top Qualified Deal' });
  await expect(movedCard).toBeVisible();
  await expect(movedCard).toContainText('50%');

  // Stage change appears in deal timeline and dashboard recent activity
  await movedCard.click();
  await expect(page.getByText('Moved from')).toBeVisible();
  await page.goto('/');
  await expect(page.getByText('Top Qualified Deal').first()).toBeVisible();

  // Drag within Proposal column (move 2nd card above 1st card, then move it back down)
  await page.goto('/pipeline');
  const propCards = page.locator('[data-droppable-stage="proposal"] .dc');
  const count = await propCards.count();
  if (count >= 2) {
    const secondName = await propCards.nth(1).locator('.nm').textContent();
    const secondId = await propCards.nth(1).getAttribute('data-deal-id');
    const timelineBefore = (await (
      await page.request.get(`/api/deals/${secondId}/timeline`)
    ).json()) as unknown[];

    const withinMove = page.waitForResponse((r) => r.url().includes('/move') && r.request().method() === 'POST');
    await dragBetween(page, propCards.nth(1), propCards.nth(0));
    expect((await withinMove).ok()).toBeTruthy();

    await page.reload();
    await expect(page.locator('[data-droppable-stage="proposal"] .dc').first().locator('.nm')).toHaveText(secondName!);
    const timelineAfter = (await (
      await page.request.get(`/api/deals/${secondId}/timeline`)
    ).json()) as unknown[];
    expect(timelineAfter.length).toBe(timelineBefore.length);
  }
});

fxTest('pipeline: drop on folded Won updates dashboard, and drag from Lost panel back to open column (R-PIPE-9, R-DATA-8)', async ({ page }) => {
  const dashBefore = (await (await page.request.get('/api/dashboard')).json()) as {
    headline: { won_this_month_cents: number };
  };

  await page.goto('/pipeline');
  const card = page.locator('[data-droppable-stage="negotiation"] .dc').first();
  const wonFold = page.locator('[data-droppable-stage="won"]');
  const winMove = page.waitForResponse((r) => r.url().includes('/move') && r.request().method() === 'POST');
  await dragBetween(page, card, wonFold);
  expect((await winMove).ok()).toBeTruthy();

  const dashAfter = (await (await page.request.get('/api/dashboard')).json()) as {
    headline: { won_this_month_cents: number };
  };
  expect(dashAfter.headline.won_this_month_cents).toBeGreaterThan(dashBefore.headline.won_this_month_cents);

  // Open Lost panel and drag a deal back to New
  await page.locator('[data-droppable-stage="lost"]').click();
  const lostPanel = page.getByRole('complementary', { name: 'Lost deals' });
  await expect(lostPanel).toBeVisible();
  const lostCard = lostPanel.locator('.closed-item').first();
  const lostName = await lostCard.locator('a').textContent();
  const newCol = page.locator('[data-droppable-stage="new"]');
  const reopenMove = page.waitForResponse((r) => r.url().includes('/move') && r.request().method() === 'POST');
  await dragBetween(page, lostCard, newCol);
  expect((await reopenMove).ok()).toBeTruthy();

  await expect(newCol.locator('.dc', { hasText: lostName! })).toBeVisible();
});

fxTest('pipeline: rolls back card and totals when server refuses a move (R-PIPE-6)', async ({ page }) => {
  allowConsoleErrors(page, /Failed to load resource|500/);
  await page.goto('/pipeline');
  const summaryBefore = await page.getByLabel('Pipeline summary').textContent();
  const newCol = page.locator('[data-droppable-stage="new"]');
  const card = newCol.locator('.dc').first();
  const cardName = await card.locator('.nm').textContent();
  const proposalCol = page.locator('[data-droppable-stage="proposal"]');

  await page.route('**/api/deals/*/move', (route) => route.fulfill({ status: 500, body: 'Refused' }));
  await dragBetween(page, card, proposalCol.locator('.dc').first());

  await expect(page.getByText("Couldn't move deal. It was returned to its previous spot.")).toBeVisible();
  await expect(newCol.locator('.dc', { hasText: cardName! })).toBeVisible();
  expect(await page.getByLabel('Pipeline summary').textContent()).toEqual(summaryBefore);
});
