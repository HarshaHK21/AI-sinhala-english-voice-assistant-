import { useLayoutEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { useChat } from '../hooks/useChat';
import { useOnline } from '../hooks/useMediaQuery';
import { useUi } from '../hooks/useUi';
import { IconMic, IconSend } from './icons';

const MAX_HEIGHT = 200;

export function Composer({ isMobile }: { isMobile: boolean }) {
  const { send, isPending } = useChat();
  const { openVoice } = useUi();
  const online = useOnline();
  const [text, setText] = useState('');
  const ref = useRef<HTMLTextAreaElement>(null);
  const canSend = text.trim().length > 0 && !isPending && online;

  // Auto-grow the textarea with its content, up to MAX_HEIGHT.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, MAX_HEIGHT)}px`;
    el.style.overflowY = el.scrollHeight > MAX_HEIGHT ? 'auto' : 'hidden';
  }, [text]);

  function submit(e?: FormEvent) {
    e?.preventDefault();
    if (!canSend) return;
    send(text);
    setText('');
    ref.current?.focus();
  }

  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    // Sinhala IMEs use Enter to commit a composition: never send mid-composition.
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing && e.keyCode !== 229) {
      e.preventDefault();
      submit();
    }
  }

  return (
    <div className="border-t border-line bg-bg px-3 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6">
      <form onSubmit={submit} className="mx-auto w-full max-w-3xl" aria-label="Ask a question">
        <label htmlFor="composer-input" className="mb-1.5 block text-xs font-medium text-muted">
          Ask in Sinhala or English · <span lang="si">සිංහලෙන් හෝ ඉංග්{'‍'}රීසියෙන් අසන්න</span>
        </label>
        <div className="flex items-end gap-2 rounded-2xl border border-line-strong bg-card p-1.5 focus-within:ring-2 focus-within:ring-primary/40">
          <textarea
            id="composer-input"
            ref={ref}
            rows={1}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="e.g. Tell me about Sigiriya"
            aria-describedby="composer-hint"
            className="text-wrap-safe max-h-[200px] min-h-11 flex-1 resize-none border-0 bg-transparent px-2.5 py-2.5 text-[15px] leading-6 outline-none placeholder:text-muted/80 focus-visible:outline-none"
          />
          <button
            type="button"
            onClick={openVoice}
            aria-label="Voice input"
            data-testid="mic-button"
            className={`btn shrink-0 rounded-xl ${
              isMobile ? 'size-14 bg-primary-tint text-primary' : 'btn-ghost btn-icon text-primary'
            }`}
          >
            <IconMic size={isMobile ? 26 : 20} />
          </button>
          <button
            type="submit"
            aria-label="Send"
            data-testid="send-button"
            disabled={!canSend}
            className={`btn btn-primary btn-icon shrink-0 rounded-xl ${isMobile ? 'size-14' : ''}`}
          >
            <IconSend size={isMobile ? 22 : 20} />
          </button>
        </div>
        <p id="composer-hint" className="mt-1.5 mb-0 text-center text-xs text-muted">
          Answers are limited to curated heritage sources and may be incomplete.
          <span className="sr-only"> Press Enter to send, Shift+Enter for a new line.</span>
        </p>
      </form>
    </div>
  );
}
