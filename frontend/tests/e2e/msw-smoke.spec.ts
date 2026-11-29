import { expect, test } from '@playwright/test';
import { Q_SIGIRIYA_EN } from '../../src/lib/examples';
import { ask, lastAnswer } from './helpers/chat';

/** Runs with service workers ALLOWED: verifies the real MSW dev mocks end to end. */
test('MSW dev mocks answer a question', async ({ page }) => {
  await page.goto('/');
  await page.waitForFunction(() => !!navigator.serviceWorker?.controller, null, {
    timeout: 15_000,
  });

  await ask(page, Q_SIGIRIYA_EN);
  const answer = await lastAnswer(page);
  await expect(answer).toHaveAttribute('data-status', 'done');
  await expect(answer.getByTestId('claim-row')).toHaveCount(3);
  await expect(page.getByTestId('source-card')).toHaveCount(3);
});
