import { expect, test } from '@playwright/test';
import { Q_SIGIRIYA_EN } from '../../src/lib/examples';
import { ask, composer, lastAnswer } from './helpers/chat';
import { mockApi } from './helpers/mockApi';

test.beforeEach(async ({ page }) => {
  await mockApi(page);
  await page.goto('/');
});

test('English question shows answer, 3 claim rows and 3 source cards', async ({ page }) => {
  await ask(page, Q_SIGIRIYA_EN);

  await expect(page.getByTestId('loading')).toBeVisible();
  const answer = await lastAnswer(page);

  await expect(answer.getByTestId('answer-text')).toContainText(
    'Sigiriya is an ancient rock fortress',
  );
  await expect(answer.getByTestId('claim-row')).toHaveCount(3);
  await expect(answer.getByTestId('claim-summary')).toHaveText(
    '3 claims · 2 supported · 1 not enough evidence',
  );
  await expect(answer.getByTestId('uncertainty-note')).toBeVisible();

  // Removed NEI claim is struck through.
  const nei = answer.locator('[data-testid="claim-row"][data-label="NEI"] p');
  await expect(nei).toHaveClass(/line-through/);

  const panel = page.locator('#evidence-panel');
  await expect(panel.getByTestId('source-card')).toHaveCount(3);
  await expect(panel.getByTestId('retrieval-method')).toContainText('Hybrid · dense + BM25 · RRF');
  await expect(panel.locator('[data-used="false"]')).toHaveCount(1);
  await expect(answer.getByTestId('sources-button')).toHaveText(/3 sources/);
});

test('clicking citation [1] highlights source 1', async ({ page }) => {
  await ask(page, Q_SIGIRIYA_EN);
  const answer = await lastAnswer(page);

  await answer
    .getByRole('button', { name: /^Source 1:/ })
    .first()
    .click();

  const source1 = page.locator('#evidence-panel [data-testid="source-card"][data-source="1"]');
  await expect(source1).toHaveAttribute('data-highlighted', 'true');
  await expect(source1).toBeFocused();
  await expect(source1).toBeInViewport();
  await expect(
    page.locator('#evidence-panel [data-testid="source-card"][data-source="2"]'),
  ).toHaveAttribute('data-highlighted', 'false');
});

test('Shift+Enter adds a newline, Enter sends', async ({ page }) => {
  const box = composer(page);
  await box.click();
  await page.keyboard.type('Tell me');
  await page.keyboard.press('Shift+Enter');
  await page.keyboard.type('about Sigiriya');
  await expect(box).toHaveValue('Tell me\nabout Sigiriya');

  await page.keyboard.press('Enter');
  await expect(box).toHaveValue('');
  await expect(box).toBeFocused();
  await expect(page.getByTestId('user-text')).toHaveText('Tell me\nabout Sigiriya');
});

test('chat appears in Recent chats and New chat returns to the empty state', async ({ page }) => {
  await ask(page, Q_SIGIRIYA_EN);
  await lastAnswer(page);

  const recent = page.getByRole('navigation', { name: 'Recent chats' });
  await expect(recent.getByRole('button', { name: Q_SIGIRIYA_EN })).toBeVisible();

  await page.getByRole('button', { name: 'New chat' }).click();
  await expect(page.getByTestId('empty-state')).toBeVisible();

  await recent.getByRole('button', { name: Q_SIGIRIYA_EN }).click();
  await expect(page.getByTestId('assistant-message')).toHaveCount(1);
});

test('Listen requests TTS audio for the answer', async ({ page }) => {
  const api = await mockApi(page);
  await page.goto('/');
  await ask(page, Q_SIGIRIYA_EN);
  const answer = await lastAnswer(page);

  await answer.getByTestId('tts-button').click();
  await expect.poll(() => api.ttsCalls).toBe(1);
  await expect(answer.getByTestId('tts-button')).not.toHaveAttribute('data-state', 'error');
});

test('evidence panel can be collapsed and reopened', async ({ page }) => {
  await expect(page.locator('#evidence-panel')).toBeVisible();
  await page.getByRole('button', { name: 'Hide evidence panel' }).click();
  await expect(page.locator('#evidence-panel')).toHaveCount(0);
  await page.getByRole('button', { name: 'Show evidence panel' }).click();
  await expect(page.locator('#evidence-panel')).toBeVisible();
});
