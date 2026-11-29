import { HttpResponse, delay, http } from 'msw';
import type { ChatRequest } from '../types/api';
import { classify, resolveAsr, resolveChat, resolveTts } from './scenarios';

/**
 * Dev-time error simulation:
 * - `?mock=error` in the page URL makes every /api/chat call fail with 500.
 * - The question "simulate server error" fails once, then succeeds on retry.
 */
const failedOnce = new Set<string>();

function forceErrorFromUrl(): boolean {
  return (
    typeof location !== 'undefined' && new URLSearchParams(location.search).get('mock') === 'error'
  );
}

export const handlers = [
  http.post('*/api/chat', async ({ request }) => {
    const req = (await request.json()) as ChatRequest;
    let result = resolveChat(req, { forceError: forceErrorFromUrl() });

    if (classify(req.question) === 'error' && !forceErrorFromUrl()) {
      if (failedOnce.has(req.question)) {
        failedOnce.delete(req.question);
        result = resolveChat({ ...req, question: '' });
      } else {
        failedOnce.add(req.question);
      }
    }

    await delay(result.delayMs);
    return HttpResponse.json(result.body as Record<string, unknown>, { status: result.status });
  }),

  http.post('*/api/asr', async ({ request }) => {
    const form = await request.formData();
    const language = form.get('language');
    const result = resolveAsr(typeof language === 'string' ? language : null);
    await delay(result.delayMs);
    return HttpResponse.json(result.body, { status: result.status });
  }),

  http.post('*/api/tts', async () => {
    const result = resolveTts();
    await delay(result.delayMs);
    return new HttpResponse(result.body, {
      status: result.status,
      headers: { 'Content-Type': 'audio/mpeg' },
    });
  }),
];
