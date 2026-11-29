import { useEffect, useRef, type ReactNode } from 'react';
import { USE_MOCKS } from '../config';
import { usePrefersReducedMotion } from '../hooks/useMediaQuery';
import type { EvidenceTarget } from '../context/chatContext';
import type { ExperimentConfig } from '../types/api';
import type { AssistantMessage } from '../types/chat';
import { IconX } from './icons';
import { SourceCard } from './SourceCard';

const METHOD: Record<ExperimentConfig, string> = {
  E1: 'No retrieval · baseline',
  E2: 'Dense retrieval · top 5',
  E3: 'Hybrid · dense + BM25 · RRF · top 5',
  E4: 'Hybrid · dense + BM25 · RRF · top 5 · claims verified',
};

interface Props {
  message: AssistantMessage | null;
  target: EvidenceTarget | null;
  onClose?: () => void;
  closeLabel?: string;
  headingId?: string;
}

export function EvidencePanel({
  message,
  target,
  onClose,
  closeLabel = 'Close evidence',
  headingId = 'evidence-heading',
}: Props) {
  const refs = useRef(new Map<number, HTMLElement>());
  const reduced = usePrefersReducedMotion();
  const response = message?.status === 'done' ? message.response : undefined;
  const highlight = target && target.messageId === message?.id ? target.highlight : null;

  useEffect(() => {
    if (!target?.highlight) return;
    // Defer so a just-opened dialog/panel is laid out before scrolling.
    const id = requestAnimationFrame(() => {
      const el = refs.current.get(target.highlight!);
      if (!el) return;
      el.scrollIntoView({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' });
      el.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(id);
  }, [target, reduced]);

  return (
    <div className="flex h-full min-h-0 flex-col" data-testid="evidence-panel">
      <div className="flex items-start gap-2 border-b border-line px-4 py-3">
        <div className="min-w-0 flex-1">
          <h2 id={headingId} className="m-0 text-base font-semibold">
            Evidence for this answer
          </h2>
          <p className="m-0 text-xs text-muted" data-testid="retrieval-method">
            {message ? METHOD[message.request.config] : 'Sources appear here after you ask'}
          </p>
        </div>
        {onClose && (
          <button
            type="button"
            className="btn btn-ghost btn-icon -me-2"
            onClick={onClose}
            aria-label={closeLabel}
          >
            <IconX />
          </button>
        )}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
        {!message && <PanelNote>Ask a question to see the sources behind the answer.</PanelNote>}
        {message?.status === 'loading' && <PanelNote>Retrieving sources…</PanelNote>}
        {message?.status === 'error' && <PanelNote>No evidence: the request failed.</PanelNote>}
        {response && response.sources.length === 0 && (
          <PanelNote>
            {message?.request.config === 'E1'
              ? 'Baseline mode (E1) answers without retrieval, so there are no sources.'
              : response.abstained
                ? 'No retrieved source supported an answer to this question.'
                : 'No sources were returned.'}
          </PanelNote>
        )}
        {response && response.sources.length > 0 && (
          <ol className="m-0 flex list-none flex-col gap-2.5 p-0" aria-label="Sources">
            {response.sources.map((s, i) => (
              <li key={s.id}>
                <SourceCard
                  ref={(el) => {
                    if (el) refs.current.set(i + 1, el);
                    else refs.current.delete(i + 1);
                  }}
                  source={s}
                  n={i + 1}
                  domId={`source-${message!.id}-${i + 1}`}
                  highlighted={highlight === i + 1}
                />
              </li>
            ))}
          </ol>
        )}
        {USE_MOCKS && (
          <p className="mt-4 mb-1 text-xs text-muted">
            Sources in this demo are sample data from the mock API.
          </p>
        )}
      </div>
    </div>
  );
}

function PanelNote({ children }: { children: ReactNode }) {
  return (
    <p className="m-0 rounded-xl border border-dashed border-line-strong bg-card p-3 text-sm text-muted">
      {children}
    </p>
  );
}
