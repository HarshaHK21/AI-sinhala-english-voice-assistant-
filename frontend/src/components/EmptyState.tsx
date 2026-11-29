import { useChat } from '../hooks/useChat';
import { EXAMPLE_QUESTIONS } from '../lib/examples';
import { isSinhala } from '../lib/sinhala';
import { IconChat, IconLogo } from './icons';

export function EmptyState() {
  const { send } = useChat();

  return (
    <div
      data-testid="empty-state"
      className="mx-auto flex max-w-2xl flex-col items-center py-8 text-center sm:py-14"
    >
      <span className="mb-4 grid size-14 place-items-center rounded-2xl bg-primary-tint text-primary">
        <IconLogo size={30} />
      </span>
      <h2 className="m-0 text-2xl font-semibold">Ask about Sri Lankan heritage</h2>
      <p lang="si" className="mt-1 mb-0 text-muted">
        ශ්{'‍'}රී ලංකා උරුමය ගැන ඕනෑම දෙයක් අසන්න
      </p>
      <p className="mt-3 mb-6 max-w-lg text-sm text-muted">
        History, archaeological sites and culture, answered from curated sources. Every claim is
        checked and the evidence is shown beside the answer.
      </p>
      <h3 className="sr-only">Example questions</h3>
      <ul className="grid w-full gap-2 sm:grid-cols-2">
        {EXAMPLE_QUESTIONS.map((q) => (
          <li key={q}>
            <button
              type="button"
              data-testid="example-question"
              lang={isSinhala(q) ? 'si' : 'en'}
              onClick={() => send(q)}
              className="text-wrap-safe flex min-h-14 w-full cursor-pointer items-start gap-2.5 rounded-xl border border-line bg-card px-3.5 py-3 text-start text-sm transition-colors hover:border-primary hover:bg-primary-tint"
            >
              <IconChat size={18} className="mt-0.5 shrink-0 text-primary" />
              <span>{q}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
