import { expect, test } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Q_ANURADHAPURA_SI, Q_SIGIRIYA_EN, Q_SIGIRIYA_SI } from '../../src/lib/examples';
import { ask, fontsReady, lastAnswer } from './helpers/chat';
import { mockApi } from './helpers/mockApi';

/** Saves full-page screenshots of key states to docs/screenshots/ (desktop + mobile). */
const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../docs/screenshots');

test.describe.configure({ mode: 'serial' });

test('capture key states', async ({ page }, testInfo) => {
  test.setTimeout(90_000);
  const device = testInfo.project.name === 'mobile' ? 'mobile' : 'desktop';
  const shot = async (name: string) => {
    await fontsReady(page);
    // The app is a fixed-height shell (h-dvh); on mobile emulation fullPage stretches the
    // viewport and distorts dialogs, so mobile captures the (whole) viewport.
    await page.screenshot({
      path: path.join(OUT, `${device}-${name}.png`),
      fullPage: device === 'desktop',
    });
  };

  await mockApi(page, {
    delayMs: 1200, // realistic latency so the loading state is captured
    chat: (req) =>
      req.question === 'simulate server error'
        ? { status: 500, body: { detail: 'Internal server error' } }
        : undefined,
  });
  await page.goto('/');

  // 1. Empty state
  await expect(page.getByTestId('empty-state')).toBeVisible();
  await shot('01-empty');

  // 2. Loading (E4 "Checking claims…")
  await ask(page, Q_SIGIRIYA_EN);
  await expect(page.getByTestId('loading')).toContainText('Checking claims…');
  await shot('02-loading');

  // 3. English answer with claim check + evidence
  let answer = await lastAnswer(page);
  await answer
    .getByRole('button', { name: /^Source 1:/ })
    .first()
    .click();
  if (device === 'mobile') {
    await expect(page.getByTestId('evidence-sheet')).toBeVisible();
    await shot('04-evidence-sheet');
    await page.keyboard.press('Escape');
  }
  await shot('03-answer-en');

  // 4. Sinhala answer
  if (device === 'desktop') await page.getByRole('button', { name: 'New chat' }).click();
  await ask(page, Q_SIGIRIYA_SI);
  await lastAnswer(page);
  await shot('05-answer-si');

  // 5. Abstention
  await ask(page, Q_ANURADHAPURA_SI);
  answer = await lastAnswer(page);
  await expect(answer.getByTestId('abstention-card')).toBeVisible();
  await shot('06-abstention');

  // 6. Error
  await ask(page, 'simulate server error');
  answer = await lastAnswer(page);
  await expect(answer.getByTestId('error-banner')).toBeVisible();
  await shot('07-error');

  // 7. Voice mode with transcript
  await page.getByTestId('mic-button').click();
  await expect(page.getByTestId('voice-status')).toContainText('Listening');
  await page.waitForTimeout(800);
  await shot('08-voice-listening');
  await page.getByTestId('voice-stop').click();
  await expect(page.getByTestId('voice-transcript')).toHaveValue(Q_SIGIRIYA_SI);
  await shot('09-voice-transcript');
  await page.getByTestId('voice-cancel').click();

  // 8. Mobile drawer
  if (device === 'mobile') {
    await page.getByTestId('open-menu').click();
    await expect(page.getByTestId('drawer')).toBeVisible();
    await shot('10-drawer');
  }
});
