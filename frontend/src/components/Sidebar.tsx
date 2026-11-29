import { useChat } from '../hooks/useChat';
import { isSinhala } from '../lib/sinhala';
import { IconChat, IconInfo, IconLogo, IconPlus, IconX } from './icons';

interface Props {
  /** Called after choosing a chat or starting a new one (closes the mobile drawer). */
  onNavigate?: () => void;
  /** Render a close button (mobile drawer). */
  onClose?: () => void;
}

export function Sidebar({ onNavigate, onClose }: Props) {
  const { chats, activeChat, newChat, selectChat } = useChat();
  const recent = chats.filter((c) => c.messages.length > 0);

  return (
    <div className="flex h-full flex-col gap-4 p-4">
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary text-white">
          <IconLogo size={22} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-display text-base leading-tight font-semibold">Heritage Assistant</p>
          <p lang="si" className="text-sm text-muted">
            ලංකා උරුම සහායක
          </p>
        </div>
        {onClose && (
          <button
            type="button"
            className="btn btn-ghost btn-icon -me-2 -mt-1"
            onClick={onClose}
            aria-label="Close menu"
          >
            <IconX />
          </button>
        )}
      </div>

      <button
        type="button"
        className="btn btn-outline w-full justify-start"
        onClick={() => {
          newChat();
          onNavigate?.();
        }}
      >
        <IconPlus size={18} />
        New chat
      </button>

      <nav aria-labelledby="recent-heading" className="min-h-0 flex-1 overflow-y-auto">
        <h2
          id="recent-heading"
          className="mb-1 px-1 text-xs font-semibold tracking-wide text-muted uppercase"
        >
          Recent chats
        </h2>
        {recent.length === 0 ? (
          <p className="px-1 py-2 text-sm text-muted">No chats yet.</p>
        ) : (
          <ul className="flex flex-col gap-0.5">
            {recent.map((chat) => {
              const current = chat.id === activeChat?.id;
              return (
                <li key={chat.id}>
                  <button
                    type="button"
                    aria-current={current ? 'page' : undefined}
                    lang={isSinhala(chat.title) ? 'si' : undefined}
                    onClick={() => {
                      selectChat(chat.id);
                      onNavigate?.();
                    }}
                    className={`flex min-h-11 w-full cursor-pointer items-center gap-2 rounded-lg px-2 text-start text-sm ${
                      current
                        ? 'bg-primary-tint font-medium text-primary'
                        : 'text-ink hover:bg-card'
                    }`}
                  >
                    <IconChat size={16} className="shrink-0 text-muted" />
                    <span className="truncate">{chat.title}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </nav>

      <section
        aria-labelledby="about-heading"
        className="rounded-xl border border-line bg-panel p-3 text-sm"
      >
        <h2 id="about-heading" className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold">
          <IconInfo size={16} className="text-primary" />
          About the answers
        </h2>
        <ul className="list-disc space-y-1 ps-4 text-muted">
          <li>Answers use curated heritage sources only.</li>
          <li>Each claim is checked against those sources; unsupported claims are removed.</li>
          <li>Voice input may mishear names. Check the transcript before sending.</li>
        </ul>
      </section>
    </div>
  );
}
