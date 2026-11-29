import type {
  ChatRequest,
  ChatResponse,
  ExperimentConfig,
  InputMode,
  Lang,
  RequestLanguage,
} from './api';

export interface UserMessage {
  id: string;
  role: 'user';
  text: string;
  lang: Lang;
  inputMode: InputMode;
  /** ASR language for voice messages ("Voice · සිංහල"). */
  voiceLang?: Lang;
}

export interface AssistantMessage {
  id: string;
  role: 'assistant';
  status: 'loading' | 'done' | 'error';
  request: ChatRequest;
  response?: ChatResponse;
  error?: { status?: number; message: string };
}

export type Message = UserMessage | AssistantMessage;

export interface Chat {
  id: string;
  title: string;
  messages: Message[];
  updatedAt: number;
}

export interface Settings {
  config: ExperimentConfig;
  language: RequestLanguage;
  showResearchMode: boolean;
}

export interface SendOptions {
  inputMode?: InputMode;
  voiceLang?: Lang;
}
