import { createContext } from 'react';
import type { ChatController } from '../hooks/useChat';

export const ChatContext = createContext<ChatController | null>(null);

export interface EvidenceTarget {
  messageId: string;
  /** 1-based source number to highlight, or null. */
  highlight: number | null;
  /** Changes on every request so repeated clicks re-scroll. */
  nonce: number;
}

export interface UiState {
  evidence: EvidenceTarget | null;
  /** Show (and optionally highlight a source of) the evidence for an assistant message. */
  showEvidence: (messageId: string, highlight?: number | null) => void;
  /** Desktop evidence panel expanded. */
  evidenceOpen: boolean;
  setEvidenceOpen: (open: boolean) => void;
  openVoice: () => void;
}

export const UiContext = createContext<UiState | null>(null);
