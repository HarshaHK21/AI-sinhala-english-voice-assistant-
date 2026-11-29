import { expect, test } from '@playwright/test';
import { Q_SIGIRIYA_EN, Q_SIGIRIYA_SI } from '../../src/lib/examples';
import { ask, lastAnswer, selectRadio } from './helpers/chat';
import { mockApi } from './helpers/mockApi';

test('language toggle changes the request language', async ({ page }) => {
  await mockApi(page);
  await page.goto('/');

  const cases = [
    { radio: 'English', expected: 'en' },
    { radio: 'සිංහල', expected: 'si' },
    { radio: 'Auto', expected: 'auto' },
  ] as const;

  for (const { radio, expected } of cases) {
    await selectRadio(page, radio);
    const request = page.waitForRequest(
      (r) => r.url().endsWith('/api/chat') && r.method() === 'POST',
    );
    await ask(page, Q_SIGIRIYA_SI);
    const body = (await request).postDataJSON() as { language: string };
    expect(body.language).toBe(expected);
    await lastAnswer(page);
  }
});

test('forcing English answers a Sinhala question in English', async ({ page }) => {
  await mockApi(page);
  await page.goto('/');
  await selectRadio(page, 'English');
  await ask(page, Q_SIGIRIYA_SI);
  const answer = await lastAnswer(page);
  await expect(answer.locator('[lang="en"]').first()).toContainText('Sigiriya');
});

test('Auto answers in the language of the question', async ({ page }) => {
  await mockApi(page);
  await page.goto('/');
  await ask(page, Q_SIGIRIYA_EN);
  let answer = await lastAnswer(page);
  await expect(answer.getByTestId('answer-text')).toContainText('Sigiriya is');

  await ask(page, Q_SIGIRIYA_SI);
  answer = await lastAnswer(page);
  await expect(answer.getByTestId('answer-text')).toContainText('සීගිරිය');
});
