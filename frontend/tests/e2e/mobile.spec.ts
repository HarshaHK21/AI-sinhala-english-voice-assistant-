import { expect, test } from '@playwright/test';
import { Q_SIGIRIYA_EN } from '../../src/lib/examples';
import { ask, lastAnswer } from './helpers/chat';
import { mockApi } from './helpers/mockApi';

test.beforeEach(async ({ page }) => {
  await mockApi(page);
  await page.goto('/');
});

test('single column: no sidebar or evidence panel inline', async ({ page }) => {
  await expect(page.getByTestId('sidebar')).toHaveCount(0);
  await expect(page.locator('#evidence-panel')).toHaveCount(0);
  const mic = await page.getByTestId('mic-button').boundingBox();
  expect(mic?.width).toBeGreaterThanOrEqual(56);
  expect(mic?.height).toBeGreaterThanOrEqual(56);
});

test('menu drawer opens and closes', async ({ page }) => {
  await page.getByTestId('open-menu').click();
  const drawer = page.getByTestId('drawer');
  await expect(drawer).toBeVisible();
  await expect(drawer.getByRole('button', { name: 'New chat' })).toBeVisible();
  await expect(drawer).toContainText('About the answers');

  await page.keyboard.press('Escape');
  await expect(drawer).toBeHidden();
  await expect(page.getByTestId('open-menu')).toBeFocused();
});

test('evidence bottom sheet opens from the "N sources" button', async ({ page }) => {
  await ask(page, Q_SIGIRIYA_EN);
  const answer = await lastAnswer(page);
  await answer.getByTestId('sources-button').click();

  const sheet = page.getByTestId('evidence-sheet');
  await expect(sheet).toBeVisible();
  await expect(sheet.getByRole('heading', { name: 'Evidence for this answer' })).toBeVisible();
  await expect(sheet.getByTestId('source-card')).toHaveCount(3);

  await sheet.getByRole('button', { name: 'Close evidence' }).click();
  await expect(sheet).toBeHidden();
});

test('citation chip opens the sheet and highlights the source', async ({ page }) => {
  await ask(page, Q_SIGIRIYA_EN);
  const answer = await lastAnswer(page);
  await answer
    .getByRole('button', { name: /^Source 2:/ })
    .first()
    .click();

  const card = page
    .getByTestId('evidence-sheet')
    .locator('[data-testid="source-card"][data-source="2"]');
  await expect(card).toHaveAttribute('data-highlighted', 'true');
  await expect(card).toBeFocused();
});

test('voice mode is full screen on mobile', async ({ page }) => {
  await page.getByTestId('mic-button').click();
  const dialog = page.getByTestId('voice-dialog');
  await expect(dialog).toBeVisible();
  const box = await dialog.boundingBox();
  const viewport = page.viewportSize();
  expect(box?.width).toBe(viewport?.width);
  expect(Math.round(box?.height ?? 0)).toBe(viewport?.height);
});
