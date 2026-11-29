import { useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { ApiError, postChat } from '../api/client';
import { ChatContext } from '../context/chatContext';
import { detectLang, normalizeInput } from '../lib/sinhala';
import { truncateGraphemes, uid } from '../lib/text';
import type { ChatRequest } from '../types/api';
import type { AssistantMessage, Chat, Message, SendOptions, Settings } from '../types/chat';

const CHATS_KEY = 'heritage.chats.v1';
const SETTINGS_KEY = 'heritage.settings.v1';
const MAX_CHATS = 20;

export const DEFAULT_SETTINGS: Settings = {
  config: 'E4',
  language: 'auto',
  showResearchMode: true,
};

/* ------------------------------ reducer ------------------------------ */

interface State {
  chats: Chat[];
  activeChatId: string | null;
}

type Action =
  | { type: 'new' }
  | { type: 'select'; id: string }
  | { type: 'exchange'; chatId: string; messages: Message[]; title: string }
  | { type: 'assistant'; chatId: string; id: string; patch: Partial<AssistantMessage> };

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'new':
      return { ...state, activeChatId: null };
    case 'select':
      return { ...state, activeChatId: action.id };
    case 'exchange': {
      const existing = state.chats.find((c) => c.id === action.chatId);
      const chat: Chat = existing
        ? {
            ...existing,
            messages: [...existing.messages, ...action.messages],
            updatedAt: Date.now(),
          }
        : {
            id: action.chatId,
            title: action.title,
            messages: action.messages,
            updatedAt: Date.now(),
          };
      const others = state.chats.filter((c) => c.id !== action.chatId);
      return { chats: [chat, ...others].slice(0, MAX_CHATS), activeChatId: action.chatId };
    }
    case 'assistant':
      return {
        ...state,
        chats: state.chats.map((c) =>
          c.id !== action.chatId
            ? c
            : {
                ...c,
                messages: c.messages.map((m) =>
                  m.id === action.id && m.role === 'assistant' ? { ...m, ...action.patch } : m,
                ),
              },
        ),
      };
  }
}

function loadChats(): Chat[] {
  try {
    const raw = localStorage.getItem(CHATS_KEY);
    const chats = raw ? (JSON.parse(raw) as Chat[]) : [];
    // A reload interrupts in-flight requests: show them as retryable errors.
    return chats.map((c) => ({
      ...c,
      messages: c.messages.map((m) =>
        m.role === 'assistant' && m.status === 'loading'
          ? { ...m, status: 'error' as const, error: { message: 'The request was interrupted.' } }
          : m,
      ),
    }));
  } catch {
    return [];
  }
}

function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    return raw
      ? { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<Settings>) }
      : DEFAULT_SETTINGS;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function describeError(err: unknown): { status?: number; message: string } {
  if (err instanceof ApiError) {
    return { status: err.status, message: `The server returned an error (${err.status}).` };
  }
  return { message: 'Could not reach the server. Check your connection and try again.' };
}

/* ------------------------------ controller ------------------------------ */

export function useChatController() {
  const [state, dispatch] = useReducer(reducer, undefined, () => ({
    chats: loadChats(),
    activeChatId: null,
  }));
  const [settings, setSettings] = useState<Settings>(loadSettings);
  const [announcement, setAnnouncement] = useState('');
  const controllers = useRef(new Map<string, AbortController>());

  useEffect(() => {
    try {
      localStorage.setItem(CHATS_KEY, JSON.stringify(state.chats));
    } catch {
      /* storage full or disabled */
    }
  }, [state.chats]);

  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      /* ignore */
    }
  }, [settings]);

  useEffect(() => {
    const map = controllers.current;
    return () => map.forEach((c) => c.abort());
  }, []);

  const announce = useCallback((msg: string) => {
    // Re-set to force screen readers to read repeated messages.
    setAnnouncement('');
    requestAnimationFrame(() => setAnnouncement(msg));
  }, []);

  const run = useCallback(
    async (chatId: string, assistantId: string, req: ChatRequest) => {
      const ctrl = new AbortController();
      controllers.current.set(assistantId, ctrl);
      announce(req.config === 'E4' ? 'Finding sources and checking claims…' : 'Finding an answer…');
      try {
        const response = await postChat(req, ctrl.signal);
        // The message itself is read by the role="log" live region; no duplicate announcement.
        dispatch({
          type: 'assistant',
          chatId,
          id: assistantId,
          patch: { status: 'done', response },
        });
      } catch (err) {
        if (ctrl.signal.aborted) return;
        const error = describeError(err);
        // ErrorBanner uses role="alert", which announces itself.
        dispatch({ type: 'assistant', chatId, id: assistantId, patch: { status: 'error', error } });
      } finally {
        controllers.current.delete(assistantId);
      }
    },
    [announce],
  );

  const send = useCallback(
    (text: string, opts: SendOptions = {}) => {
      const question = normalizeInput(text);
      if (!question) return;
      const chatId = state.activeChatId ?? uid();
      const inputMode = opts.inputMode ?? 'text';
      const req: ChatRequest = {
        question,
        language: settings.language,
        config: settings.config,
        input_mode: inputMode,
      };
      const assistantId = uid();
      dispatch({
        type: 'exchange',
        chatId,
        title: truncateGraphemes(question, 42),
        messages: [
          {
            id: uid(),
            role: 'user',
            text: question,
            lang: detectLang(question),
            inputMode,
            voiceLang: opts.voiceLang,
          },
          { id: assistantId, role: 'assistant', status: 'loading', request: req },
        ],
      });
      void run(chatId, assistantId, req);
    },
    [run, settings, state.activeChatId],
  );

  const retry = useCallback(
    (assistantId: string) => {
      const chat = state.chats.find((c) => c.messages.some((m) => m.id === assistantId));
      const msg = chat?.messages.find((m) => m.id === assistantId);
      if (!chat || !msg || msg.role !== 'assistant') return;
      dispatch({
        type: 'assistant',
        chatId: chat.id,
        id: assistantId,
        patch: { status: 'loading', error: undefined },
      });
      void run(chat.id, assistantId, msg.request);
    },
    [run, state.chats],
  );

  const newChat = useCallback(() => dispatch({ type: 'new' }), []);
  const selectChat = useCallback((id: string) => dispatch({ type: 'select', id }), []);
  const updateSettings = useCallback(
    (patch: Partial<Settings>) => setSettings((s) => ({ ...s, ...patch })),
    [],
  );

  const activeChat = useMemo(
    () => state.chats.find((c) => c.id === state.activeChatId) ?? null,
    [state.chats, state.activeChatId],
  );
  const isPending = !!activeChat?.messages.some(
    (m) => m.role === 'assistant' && m.status === 'loading',
  );

  return {
    chats: state.chats,
    activeChat,
    isPending,
    settings,
    updateSettings,
    send,
    retry,
    newChat,
    selectChat,
    announcement,
    announce,
  };
}

export type ChatController = ReturnType<typeof useChatController>;

/** Access the chat controller provided by <ChatProvider>. */
export function useChat(): ChatController {
  const ctx = useContext(ChatContext);
  if (!ctx) throw new Error('useChat must be used inside <ChatProvider>');
  return ctx;
}
