import { expect, test } from '@playwright/test';
import { Q_SIGIRIYA_EN } from '../../src/lib/examples';
import { ask, lastAnswer } from './helpers/chat';
import { mockApi } from './helpers/mockApi';

test('a 500 response shows the error banner and retry works', async ({ page }) => {
  const api = await mockApi(page, {
    chat: (_req, attempt) =>
      attempt === 0 ? { status: 500, body: { detail: 'Internal server error' } } : undefined,
  });
  await page.goto('/');

  await ask(page, Q_SIGIRIYA_EN);
  const message = await lastAnswer(page);
  await expect(message).toHaveAttribute('data-status', 'error');

  const banner = message.getByTestId('error-banner');
  await expect(banner).toBeVisible();
  await expect(banner).toHaveAttribute('role', 'alert');
  await expect(banner).toContainText('The server returned an error (500).');

  await banner.getByRole('button', { name: 'Retry' }).click();
  await expect(page.getByTestId('loading')).toBeVisible();
  const retried = await lastAnswer(page);
  await expect(retried).toHaveAttribute('data-status', 'done');
  await expect(retried.getByTestId('answer-text')).toContainText('Sigiriya');
  await expect(page.getByTestId('error-banner')).toHaveCount(0);
  expect(api.chatRequests).toHaveLength(2);
  expect(api.chatRequests[1]).toEqual(api.chatRequests[0]);
});

test('the mock "simulate server error" question returns 500', async ({ page }) => {
  await mockApi(page);
  await page.goto('/');
  await ask(page, 'simulate server error');
  const message = await lastAnswer(page);
  await expect(message.getByTestId('error-banner')).toBeVisible();
});

test('offline state shows a banner and disables sending', async ({ page, context }) => {
  await mockApi(page);
  await page.goto('/');
  await context.setOffline(true);
  await expect(page.getByTestId('offline-banner')).toContainText("You're offline");
  await page.getByRole('textbox', { name: /Ask in Sinhala or English/ }).fill(Q_SIGIRIYA_EN);
  await expect(page.getByTestId('send-button')).toBeDisabled();

  await context.setOffline(false);
  await expect(page.getByTestId('offline-banner')).toHaveCount(0);
  await expect(page.getByTestId('send-button')).toBeEnabled();
});
