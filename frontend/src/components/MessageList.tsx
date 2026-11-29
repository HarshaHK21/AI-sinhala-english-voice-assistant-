import { useEffect, useRef } from 'react';
import { useChat } from '../hooks/useChat';
import { usePrefersReducedMotion } from '../hooks/useMediaQuery';
import { AssistantMessage } from './AssistantMessage';
import { EmptyState } from './EmptyState';
import { UserMessage } from './UserMessage';

export function MessageList() {
  const { activeChat, isPending } = useChat();
  const endRef = useRef<HTMLDivElement>(null);
  const reduced = usePrefersReducedMotion();
  const messages = activeChat?.messages ?? [];
  const lastStatus = (() => {
    const last = messages.at(-1);
    return last?.role === 'assistant' ? last.status : last?.role;
  })();

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end', behavior: reduced ? 'auto' : 'smooth' });
  }, [messages.length, lastStatus, reduced]);

  return (
    <div className="min-h-0 flex-1 overflow-y-auto" data-testid="message-scroll">
      <div className="mx-auto w-full max-w-3xl px-3 py-5 sm:px-6">
        {messages.length === 0 ? (
          <EmptyState />
        ) : (
          <div
            role="log"
            aria-live="polite"
            aria-relevant="additions text"
            aria-busy={isPending}
            aria-label="Conversation"
            className="flex flex-col gap-5"
          >
            {messages.map((m) =>
              m.role === 'user' ? (
                <UserMessage key={m.id} message={m} />
              ) : (
                <AssistantMessage key={m.id} message={m} />
              ),
            )}
          </div>
        )}
        <div ref={endRef} />
      </div>
    </div>
  );
}
