import { expect, test } from '@playwright/test';
import { Q_ABSTAIN_EN, Q_ANURADHAPURA_SI } from '../../src/lib/examples';
import { ABSTAIN_EN, ABSTAIN_SI } from '../../src/mocks/fixtures';
import { ask, lastAnswer } from './helpers/chat';
import { mockApi } from './helpers/mockApi';

test.beforeEach(async ({ page }) => {
  await mockApi(page);
  await page.goto('/');
});

test('Anuradhapura question shows the abstention card with no claim list', async ({ page }) => {
  await ask(page, Q_ANURADHAPURA_SI);
  const answer = await lastAnswer(page);

  const card = answer.getByTestId('abstention-card');
  await expect(card).toBeVisible();
  await expect(card).toContainText('Answer withheld · no supporting source');
  // Message in the question's language (Sinhala), plus a rephrase hint.
  await expect(card.locator('p[lang="si"]').first()).toHaveText(ABSTAIN_SI);
  await expect(card.locator('p[lang="si"]')).toHaveCount(2);

  await expect(answer.getByTestId('claim-check')).toHaveCount(0);
  await expect(answer.getByTestId('claim-row')).toHaveCount(0);
  await expect(answer.getByTestId('sources-button')).toHaveCount(0);
  await expect(page.locator('#evidence-panel')).toContainText(
    'No retrieved source supported an answer',
  );
});

test('English abstention is shown in English', async ({ page }) => {
  await ask(page, Q_ABSTAIN_EN);
  const answer = await lastAnswer(page);
  await expect(answer.getByTestId('abstention-card').locator('p[lang="en"]').first()).toHaveText(
    ABSTAIN_EN,
  );
});
