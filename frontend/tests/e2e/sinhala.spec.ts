import { expect, test } from '@playwright/test';
import { Q_ANURADHAPURA_SI, Q_SIGIRIYA_SI } from '../../src/lib/examples';
import { parseCitations } from '../../src/lib/text';
import { ANSWER_SI_VERIFIED } from '../../src/mocks/fixtures';
import { ask, lastAnswer } from './helpers/chat';
import { mockApi } from './helpers/mockApi';

const ZWJ = '‍';

/** textContent of the rendered answer: citation chips render their number only. */
const RENDERED_SI = parseCitations(ANSWER_SI_VERIFIED)
  .map((p) => (p.kind === 'text' ? p.text : String(p.n)))
  .join('');

test.beforeEach(async ({ page }) => {
  await mockApi(page);
  await page.goto('/');
});

test('Sinhala answer renders exactly, including ZWJ conjuncts', async ({ page }) => {
  await ask(page, Q_SIGIRIYA_SI);

  const user = page.getByTestId('user-text');
  await expect(user).toHaveAttribute('lang', 'si');
  expect(await user.textContent()).toBe(Q_SIGIRIYA_SI);

  const answer = await lastAnswer(page);
  const text = answer.getByTestId('answer-text');
  const content = await text.textContent();

  // Exact string, ZWJ (U+200D) included: මධ්‍යම, ශ්‍රී, කාශ්‍යප, ක්‍රි.ව.
  expect(content).toBe(RENDERED_SI);
  expect(content).toContain(`ක්${ZWJ}රි.ව.`);
  expect(content).toContain(`ශ්${ZWJ}රී`);
  expect(content?.split(ZWJ).length).toBe(RENDERED_SI.split(ZWJ).length);
  // Without ZWJ the conjunct would be the wrong spelling ක්රි.
  expect(content).not.toContain('ක්රි');

  await expect(answer.locator('[lang="si"]').first()).toBeVisible();
  const family = await text.evaluate((el) => getComputedStyle(el).fontFamily);
  expect(family).toContain('Noto Sans Sinhala');
});

test('question with ZWJ is sent and displayed unchanged (NFC only)', async ({ page }) => {
  const request = page.waitForRequest('**/api/chat');
  await ask(page, Q_ANURADHAPURA_SI);

  const body = (await request).postDataJSON() as { question: string };
  expect(body.question).toBe(Q_ANURADHAPURA_SI);
  expect(body.question).toContain(`ක්${ZWJ}රි.පූ.`);

  expect(await page.getByTestId('user-text').textContent()).toBe(Q_ANURADHAPURA_SI);
  expect(await page.getByRole('heading', { level: 1 }).textContent()).toContain(`ක්${ZWJ}රි.පූ.`);
});

test('long Sinhala words wrap without horizontal overflow', async ({ page }) => {
  const longWord = 'අනුරාධපුරයේපුරාවිද්‍යාත්මකස්ථානසංරක්ෂණවැඩසටහන'.repeat(4);
  await ask(page, longWord);
  const bubble = page.getByTestId('user-text');
  await expect(bubble).toBeVisible();
  const overflow = await page
    .getByTestId('message-scroll')
    .evaluate((el) => el.scrollWidth - el.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});
