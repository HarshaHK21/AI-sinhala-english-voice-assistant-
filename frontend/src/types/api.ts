/**
 * API contract between the chat frontend and the FastAPI backend.
 * Mirrors MASTER_PROMPT section 4. Keep this file and the README in sync.
 */

export type Lang = 'si' | 'en';
export type RequestLanguage = 'auto' | Lang;
export type ExperimentConfig = 'E1' | 'E2' | 'E3' | 'E4';
export type InputMode = 'text' | 'voice';
export type ClaimLabel = 'SUPPORTED' | 'REFUTED' | 'NEI';

/** POST /api/chat request body */
export interface ChatRequest {
  question: string;
  language: RequestLanguage;
  config: ExperimentConfig;
  input_mode: InputMode;
}

export interface Claim {
  text: string;
  label: ClaimLabel;
  source_ids: string[];
}

export interface Source {
  id: string;
  title: string;
  institution: string;
  language: Lang;
  excerpt: string;
  url?: string;
  dense_rank?: number;
  bm25_rank?: number;
  /** Whether the generator actually cited / used this retrieved passage. */
  used: boolean;
}

/** POST /api/chat response body */
export interface ChatResponse {
  answer: string;
  language: Lang;
  abstained: boolean;
  claims: Claim[];
  sources: Source[];
  latency_ms: number;
}

/** POST /api/asr response body (request is multipart: audio Blob + language) */
export interface AsrResponse {
  transcript: string;
  language: Lang;
}

/** POST /api/tts request body (response is audio/mpeg) */
export interface TtsRequest {
  text: string;
  language: Lang;
}

export const CONFIG_LABELS: Record<ExperimentConfig, { short: string; long: string }> = {
  E1: { short: 'E1', long: 'No retrieval (baseline)' },
  E2: { short: 'E2', long: 'Dense RAG' },
  E3: { short: 'E3', long: 'Hybrid RAG · dense + BM25 · RRF' },
  E4: { short: 'E4', long: 'Hybrid RAG + claim verification' },
};
