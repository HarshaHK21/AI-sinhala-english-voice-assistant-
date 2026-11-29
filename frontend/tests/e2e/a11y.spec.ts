import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { Q_ANURADHAPURA_SI, Q_SIGIRIYA_EN } from '../../src/lib/examples';
import { ask, composer, lastAnswer } from './helpers/chat';
import { mockApi } from './helpers/mockApi';

async function expectNoSeriousViolations(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  const serious = results.violations.filter(
    (v) => v.impact === 'serious' || v.impact === 'critical',
  );
  const summary = serious.map((v) => ({
    id: v.id,
    impact: v.impact,
    help: v.help,
    nodes: v.nodes.map((n) => n.target.join(' ')).slice(0, 5),
  }));
  expect(summary).toEqual([]);
}

test.beforeEach(async ({ page }) => {
  await mockApi(page);
  await page.goto('/');
});

test('empty state has no serious or critical violations', async ({ page }) => {
  await expect(page.getByTestId('empty-state')).toBeVisible();
  await expectNoSeriousViolations(page);
});

test('answer state has no serious or critical violations', async ({ page }) => {
  await ask(page, Q_SIGIRIYA_EN);
  await lastAnswer(page);
  await expectNoSeriousViolations(page);
});

test('abstention state has no serious or critical violations', async ({ page }) => {
  await ask(page, Q_ANURADHAPURA_SI);
  const answer = await lastAnswer(page);
  await expect(answer.getByTestId('abstention-card')).toBeVisible();
  await expectNoSeriousViolations(page);
});

test('voice dialog has no serious or critical violations', async ({ page }) => {
  await page.getByTestId('mic-button').click();
  await expect(page.getByTestId('voice-status')).toContainText('Listening');
  await expectNoSeriousViolations(page);
});

test('keyboard-only: skip link, type and send with Enter', async ({ page }) => {
  // The app renders after the mock bootstrap; wait for it before tabbing.
  await expect(page.getByTestId('empty-state')).toBeVisible();
  await page.keyboard.press('Tab');
  const skip = page.getByRole('link', { name: 'Skip to question box' });
  await expect(skip).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(composer(page)).toBeFocused();

  await page.keyboard.type(Q_SIGIRIYA_EN);
  await page.keyboard.press('Enter');
  const answer = await lastAnswer(page);
  await expect(answer.getByTestId('answer-text')).toContainText('Sigiriya');
  await expect(composer(page)).toBeFocused();
});

test('message list is an aria-live log', async ({ page }) => {
  await ask(page, Q_SIGIRIYA_EN);
  const log = page.getByRole('log', { name: 'Conversation' });
  await expect(log).toHaveAttribute('aria-live', 'polite');
  await lastAnswer(page);
  await expect(log).toHaveAttribute('aria-busy', 'false');
});

test('interactive controls meet the 44px touch target', async ({ page }) => {
  const targets = [
    page.getByTestId('send-button'),
    page.getByTestId('mic-button'),
    page.getByRole('button', { name: 'New chat' }),
    page.getByRole('button', { name: 'Settings' }),
  ];
  for (const t of targets) {
    const box = await t.boundingBox();
    // 0.5 px tolerance: headed runs with OS display scaling report e.g. 43.99 px.
    expect(box?.height).toBeGreaterThanOrEqual(43.5);
    expect(box?.width).toBeGreaterThanOrEqual(43.5);
  }
});
