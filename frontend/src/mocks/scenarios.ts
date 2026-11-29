/**
 * Pure, framework-free mock resolver: (request) → { status, body, delayMs }.
 *
 * Both the MSW browser handlers (dev) and the Playwright `mockApi` helper (e2e)
 * use this module, so dev and tests always see the same scenarios.
 * No browser or Vite APIs (no import.meta.env, no window) may be used here.
 */
import { detectLang, normalizeInput } from '../lib/sinhala';
import type { ChatRequest, ChatResponse, Lang } from '../types/api';
import {
  ASR_TRANSCRIPTS,
  E1_GENERIC_EN,
  E1_GENERIC_SI,
  Q_SERVER_ERROR,
  abstention,
  e1Sigiriya,
  sigiriyaEn,
  sigiriyaSi,
} from './fixtures';

export interface MockResult<T = unknown> {
  status: number;
  body: T;
  delayMs: number;
}

export interface ResolveOptions {
  /** Return HTTP 500 regardless of the question. */
  forceError?: boolean;
  /** Override the simulated latency (e.g. to speed up tests). */
  delayMs?: number;
  /** Injectable RNG for deterministic latency. */
  random?: () => number;
}

/** Realistic latency: 600–1500 ms, slightly longer for claim verification. */
export function simulatedLatency(config: ChatRequest['config'], random = Math.random): number {
  const base = 600 + Math.round(random() * 700); // 600–1300
  return Math.min(1500, config === 'E4' ? base + 200 : base);
}

type Topic = 'sigiriya' | 'abstain' | 'error' | 'unknown';

export function classify(question: string): Topic {
  const q = normalizeInput(question).toLowerCase();
  if (q.includes(Q_SERVER_ERROR)) return 'error';
  if (q.includes('anuradhapura') || q.includes('අනුරාධපුර') || q.includes('ජනගහන')) {
    return 'abstain';
  }
  if (q.includes('sigiriya') || q.includes('සීගිරිය')) return 'sigiriya';
  return 'unknown';
}

export function responseLanguage(req: Pick<ChatRequest, 'language' | 'question'>): Lang {
  return req.language === 'auto' ? detectLang(req.question) : req.language;
}

export function resolveChat(
  req: ChatRequest,
  opts: ResolveOptions = {},
): MockResult<ChatResponse | { detail: string }> {
  const delayMs = opts.delayMs ?? simulatedLatency(req.config, opts.random);
  const topic = classify(req.question);

  if (opts.forceError || topic === 'error') {
    return {
      status: 500,
      body: { detail: 'Internal server error (simulated by the mock API)' },
      delayMs,
    };
  }

  const lang = responseLanguage(req);
  const mode = req.config === 'E2' ? 'dense' : 'hybrid';
  const verified = req.config === 'E4';

  let body: Omit<ChatResponse, 'latency_ms'>;
  if (topic === 'abstain') {
    body = abstention(lang);
  } else if (req.config === 'E1') {
    body =
      topic === 'sigiriya'
        ? e1Sigiriya(lang)
        : {
            answer: lang === 'si' ? E1_GENERIC_SI : E1_GENERIC_EN,
            language: lang,
            abstained: false,
            claims: [],
            sources: [],
          };
  } else if (topic === 'sigiriya') {
    body = lang === 'si' ? sigiriyaSi(mode, verified) : sigiriyaEn(mode, verified);
  } else {
    // Unknown topic: never invent content, abstain instead.
    body = abstention(lang);
  }

  return { status: 200, body: { ...body, latency_ms: delayMs }, delayMs };
}

export function resolveAsr(language: string | null, opts: ResolveOptions = {}) {
  const lang: Lang = language === 'en' ? 'en' : 'si';
  return {
    status: 200,
    body: { transcript: ASR_TRANSCRIPTS[lang], language: lang },
    delayMs: opts.delayMs ?? 900,
  } satisfies MockResult;
}

/**
 * A short, valid, silent MP3 (MPEG-1 Layer III, 128 kbps, 44.1 kHz).
 * Each frame is a 4-byte header + zeroed side info / main data → decodes as silence.
 */
export function silentMp3(frames = 20): Uint8Array<ArrayBuffer> {
  const FRAME_LEN = 417; // floor(144 * 128000 / 44100)
  const out = new Uint8Array(new ArrayBuffer(FRAME_LEN * frames));
  for (let i = 0; i < frames; i++) {
    out.set([0xff, 0xfb, 0x90, 0x64], i * FRAME_LEN);
  }
  return out;
}

export function resolveTts(opts: ResolveOptions = {}) {
  return { status: 200, body: silentMp3(), delayMs: opts.delayMs ?? 500 } satisfies MockResult;
}
