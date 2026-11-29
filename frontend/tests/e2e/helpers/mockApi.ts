import type { Page } from '@playwright/test';
import { resolveAsr, resolveChat, resolveTts } from '../../../src/mocks/scenarios';
import type { ChatRequest } from '../../../src/types/api';

export interface ChatOverrideResult {
  status: number;
  body: unknown;
}

export interface MockApiOptions {
  /** Latency for /api/chat (ms). Default 400 so loading states are visible but tests stay fast. */
  delayMs?: number;
  /** Return a response to override the shared resolver for a given call (0-based attempt). */
  chat?: (req: ChatRequest, attempt: number) => ChatOverrideResult | undefined;
}

export interface MockApi {
  chatRequests: ChatRequest[];
  asrLanguages: string[];
  ttsCalls: number;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Mock the backend with page.route, using the SAME resolver as the MSW dev mocks
 * (src/mocks/scenarios.ts), and record requests for assertions.
 */
export async function mockApi(page: Page, opts: MockApiOptions = {}): Promise<MockApi> {
  const api: MockApi = { chatRequests: [], asrLanguages: [], ttsCalls: 0 };

  await page.route('**/api/chat', async (route) => {
    const req = route.request().postDataJSON() as ChatRequest;
    const attempt = api.chatRequests.length;
    api.chatRequests.push(req);
    const override = opts.chat?.(req, attempt);
    const result = override ?? resolveChat(req, { delayMs: opts.delayMs ?? 400 });
    await sleep(opts.delayMs ?? 400);
    await route.fulfill({ status: result.status, json: result.body });
  });

  await page.route('**/api/asr', async (route) => {
    const raw = route.request().postDataBuffer()?.toString('latin1') ?? '';
    const language = /name="language"\r\n\r\n(si|en)/.exec(raw)?.[1] ?? null;
    api.asrLanguages.push(language ?? '');
    const result = resolveAsr(language, { delayMs: 300 });
    await sleep(result.delayMs);
    await route.fulfill({ status: result.status, json: result.body });
  });

  await page.route('**/api/tts', async (route) => {
    api.ttsCalls++;
    const result = resolveTts({ delayMs: 100 });
    await route.fulfill({
      status: 200,
      contentType: 'audio/mpeg',
      body: Buffer.from(result.body),
    });
  });

  return api;
}
