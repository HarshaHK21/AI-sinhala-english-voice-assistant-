import { expect, test } from '@playwright/test';
import { Q_SIGIRIYA_EN } from '../../src/lib/examples';
import { ask, lastAnswer, selectRadio } from './helpers/chat';
import { mockApi } from './helpers/mockApi';

test('E1 baseline shows no sources and no claims', async ({ page }) => {
  const api = await mockApi(page);
  await page.goto('/');

  await selectRadio(page, 'E1');
  await ask(page, Q_SIGIRIYA_EN);
  const answer = await lastAnswer(page);

  expect(api.chatRequests[0]?.config).toBe('E1');
  await expect(answer.getByTestId('answer-text')).toBeVisible();
  await expect(answer.getByTestId('claim-check')).toHaveCount(0);
  await expect(answer.getByTestId('citation-chip')).toHaveCount(0);
  await expect(answer.getByTestId('sources-button')).toHaveCount(0);
  await expect(page.locator('#evidence-panel').getByTestId('source-card')).toHaveCount(0);
  await expect(page.locator('#evidence-panel')).toContainText('Baseline mode (E1)');
});

test('E4 shows "Checking claims…" while loading, then the claim check', async ({ page }) => {
  const api = await mockApi(page, { delayMs: 1500 });
  await page.goto('/');

  await expect(page.getByRole('radio', { name: 'E4' })).toHaveAttribute('aria-checked', 'true');
  await ask(page, Q_SIGIRIYA_EN);
  await expect(page.getByTestId('loading')).toContainText('Checking claims…');

  const answer = await lastAnswer(page);
  expect(api.chatRequests[0]?.config).toBe('E4');
  await expect(answer.getByTestId('claim-check')).toBeVisible();
  await expect(answer.getByTestId('claim-row')).toHaveCount(3);
});

test('E2 (dense) and E3 (hybrid) show sources without a claim check', async ({ page }) => {
  await mockApi(page);
  await page.goto('/');
  const panel = page.locator('#evidence-panel');

  await selectRadio(page, 'E2');
  await ask(page, Q_SIGIRIYA_EN);
  let answer = await lastAnswer(page);
  await expect(answer.getByTestId('claim-check')).toHaveCount(0);
  await expect(panel.getByTestId('retrieval-method')).toHaveText('Dense retrieval · top 5');
  await expect(panel.getByTestId('dense-rank')).toHaveCount(3);
  await expect(panel.getByTestId('bm25-rank')).toHaveCount(0);

  await selectRadio(page, 'E3');
  await ask(page, Q_SIGIRIYA_EN);
  answer = await lastAnswer(page);
  await expect(answer.getByTestId('claim-check')).toHaveCount(0);
  await expect(panel.getByTestId('retrieval-method')).toHaveText(
    'Hybrid · dense + BM25 · RRF · top 5',
  );
  await expect(panel.getByTestId('bm25-rank')).toHaveCount(3);
});

test('research mode can be hidden from settings', async ({ page }) => {
  await mockApi(page);
  await page.goto('/');
  await expect(page.getByTestId('config-switcher')).toBeVisible();

  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByRole('checkbox', { name: /Show research mode/ }).uncheck();
  await expect(page.getByTestId('config-switcher')).toHaveCount(0);
});

test('config switcher supports arrow keys', async ({ page }) => {
  await mockApi(page);
  await page.goto('/');
  const e4 = page.getByRole('radio', { name: 'E4' });
  await e4.focus();
  await page.keyboard.press('ArrowLeft');
  await expect(page.getByRole('radio', { name: 'E3' })).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByRole('radio', { name: 'E3' })).toBeFocused();
});
