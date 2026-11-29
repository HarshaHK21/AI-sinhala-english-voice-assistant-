import { expect, test } from '@playwright/test';
import { Q_SIGIRIYA_SI } from '../../src/lib/examples';
import { lastAnswer } from './helpers/chat';
import { mockApi } from './helpers/mockApi';

test('voice mode: record, stop, edit the mocked transcript, send', async ({ page }) => {
  const api = await mockApi(page);
  await page.goto('/');

  await page.getByTestId('mic-button').click();
  const dialog = page.getByTestId('voice-dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('heading', { name: 'Voice mode' })).toBeVisible();
  await expect(dialog).toContainText('sent to a speech service');

  // Fake device grants the mic; recording starts automatically.
  await expect(dialog.getByTestId('voice-status')).toContainText('Listening');
  await expect(dialog.getByTestId('waveform')).toBeVisible();
  await expect(dialog.getByTestId('voice-step').first()).toHaveAttribute('data-state', 'current');

  await page.waitForTimeout(600); // capture a little audio
  await dialog.getByTestId('voice-stop').click();

  const transcript = dialog.getByTestId('voice-transcript');
  await expect(transcript).toHaveValue(Q_SIGIRIYA_SI);
  await expect(transcript).toBeFocused();
  expect(api.asrLanguages).toEqual(['si']);
  // Reviewing: Listening + Transcribing done, nothing sent yet.
  await expect(dialog.locator('[data-testid="voice-step"][data-state="done"]')).toHaveCount(2);
  await expect(dialog.locator('[data-testid="voice-step"][data-state="current"]')).toHaveCount(0);

  // Editable before sending (e.g. to fix a misheard name).
  const edited = `${Q_SIGIRIYA_SI} කෙටියෙන්`;
  await transcript.fill(edited);
  await dialog.getByTestId('voice-send').click();

  await expect(dialog).toBeHidden({ timeout: 10_000 });
  await lastAnswer(page);
  expect(api.chatRequests[0]?.input_mode).toBe('voice');
  expect(api.chatRequests[0]?.question).toBe(edited);
  await expect(page.getByTestId('voice-label')).toHaveText(/Voice · සිංහල/);
  await expect(page.getByTestId('user-text')).toHaveText(edited);
});

test('voice language toggle sets the ASR language', async ({ page }) => {
  const api = await mockApi(page);
  await page.goto('/');
  await page.getByTestId('mic-button').click();
  const dialog = page.getByTestId('voice-dialog');
  await dialog.getByRole('radio', { name: 'English' }).click();
  await expect(dialog.getByTestId('voice-status')).toContainText('Listening');
  await page.waitForTimeout(400);
  await dialog.getByTestId('voice-stop').click();
  await expect(dialog.getByTestId('voice-transcript')).toHaveValue('Tell me about Sigiriya');
  expect(api.asrLanguages).toEqual(['en']);
});

test('cancel closes voice mode and returns focus to the mic button', async ({ page }) => {
  await mockApi(page);
  await page.goto('/');
  const mic = page.getByTestId('mic-button');
  await mic.click();
  await page.getByTestId('voice-cancel').click();
  await expect(page.getByTestId('voice-dialog')).toBeHidden();
  await expect(mic).toBeFocused();
});

test('microphone permission denied shows guidance', async ({ page }) => {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = () =>
      Promise.reject(new DOMException('Permission denied', 'NotAllowedError'));
  });
  await mockApi(page);
  await page.goto('/');
  await page.getByTestId('mic-button').click();

  const blocked = page.getByTestId('voice-blocked');
  await expect(blocked).toHaveAttribute('data-status', 'denied');
  await expect(blocked).toContainText('Microphone access is blocked');

  await blocked.getByRole('button', { name: 'Type your question instead' }).click();
  await expect(page.getByTestId('voice-dialog')).toBeHidden();
  await expect(page.getByRole('textbox', { name: /Ask in Sinhala or English/ })).toBeFocused();
});

test('unsupported browser shows a fallback message', async ({ page }) => {
  await page.addInitScript(() => {
    // @ts-expect-error simulate a browser without MediaRecorder
    delete window.MediaRecorder;
  });
  await mockApi(page);
  await page.goto('/');
  await page.getByTestId('mic-button').click();
  await expect(page.getByTestId('voice-blocked')).toHaveAttribute('data-status', 'unsupported');
});
