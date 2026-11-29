import type { AsrResponse, ChatRequest, ChatResponse, Lang, TtsRequest } from '../types/api';

/** Base URL of the backend; empty string means same origin (`/api/...`). */
export const API_BASE_URL = (import.meta.env.VITE_API_URL ?? '').replace(/\/+$/, '');

export class ApiError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

function url(path: string): string {
  return `${API_BASE_URL}${path}`;
}

async function ensureOk(res: Response): Promise<Response> {
  if (res.ok) return res;
  let detail = res.statusText || 'Request failed';
  try {
    const body = (await res.clone().json()) as { detail?: unknown; message?: unknown };
    const msg = body.detail ?? body.message;
    if (typeof msg === 'string') detail = msg;
  } catch {
    /* non-JSON error body */
  }
  throw new ApiError(res.status, detail);
}

export async function postChat(req: ChatRequest, signal?: AbortSignal): Promise<ChatResponse> {
  const res = await fetch(url('/api/chat'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(req),
    signal,
  });
  await ensureOk(res);
  return (await res.json()) as ChatResponse;
}

export async function postAsr(
  audio: Blob,
  language: Lang,
  signal?: AbortSignal,
): Promise<AsrResponse> {
  const form = new FormData();
  const ext = audio.type.includes('mp4') ? 'm4a' : 'webm';
  form.append('audio', audio, `recording.${ext}`);
  form.append('language', language);
  const res = await fetch(url('/api/asr'), { method: 'POST', body: form, signal });
  await ensureOk(res);
  return (await res.json()) as AsrResponse;
}

export async function postTts(req: TtsRequest, signal?: AbortSignal): Promise<Blob> {
  const res = await fetch(url('/api/tts'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(req),
    signal,
  });
  await ensureOk(res);
  return res.blob();
}
