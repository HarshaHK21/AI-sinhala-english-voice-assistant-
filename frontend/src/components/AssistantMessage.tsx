import { useEffect, useState } from 'react';
import { useChat } from '../hooks/useChat';
import { useUi } from '../hooks/useUi';
import { parseCitations, stripCitations } from '../lib/text';
import type { AssistantMessage as AssistantMsg } from '../types/chat';
import type { ChatResponse, ExperimentConfig, Lang } from '../types/api';
import { AbstentionCard } from './AbstentionCard';
import { CitationChip } from './CitationChip';
import { ClaimCheck } from './ClaimCheck';
import { ErrorBanner } from './ErrorBanner';
import { IconBook, IconCheck, IconCopy, IconInfo } from './icons';
import { TtsPlayer } from './TtsPlayer';
import { TypingIndicator } from './TypingIndicator';

const UNCERTAINTY: Record<Lang, (n: number) => string> = {
  en: (n) =>
    `Part of this answer was removed because the sources did not confirm it (${n} claim${n === 1 ? '' : 's'}).`,
  si: (n) => `මූලාශ්‍ර මගින් තහවුරු නොවූ කොටස් මෙම පිළිතුරෙන් ඉවත් කරන ලදී (ප්‍රකාශ ${n}).`,
};

export function AssistantMessage({ message }: { message: AssistantMsg }) {
  const { retry } = useChat();

  return (
    <article
      data-testid="assistant-message"
      data-status={message.status}
      aria-busy={message.status === 'loading'}
      aria-label="Assistant"
      className="flex max-w-[46rem] flex-col gap-2"
    >
      {message.status === 'loading' && (
        <div className="rounded-2xl border border-line bg-card px-4 py-3">
          <TypingIndicator config={message.request.config} />
        </div>
      )}
      {message.status === 'error' && (
        <ErrorBanner
          title="Something went wrong"
          onRetry={() => retry(message.id)}
          testId="error-banner"
        >
          {message.error?.message ?? 'The request failed.'}
        </ErrorBanner>
      )}
      {message.status === 'done' && message.response && (
        <AnswerBody
          messageId={message.id}
          response={message.response}
          configName={message.request.config}
        />
      )}
    </article>
  );
}

function AnswerBody({
  messageId,
  response,
  configName,
}: {
  messageId: string;
  response: ChatResponse;
  configName: ExperimentConfig;
}) {
  const { showEvidence } = useUi();

  if (response.abstained) {
    return (
      <>
        <AbstentionCard message={response.answer} language={response.language} />
        <Meta config={configName} latency={response.latency_ms} />
      </>
    );
  }

  const removed = response.claims.filter((c) => c.label !== 'SUPPORTED').length;
  const paragraphs = response.answer.split(/\n{2,}/);

  return (
    <div className="rounded-2xl border border-line bg-card p-4 shadow-[0_1px_2px_rgb(28_25_23/0.04)]">
      <div lang={response.language} className="text-wrap-safe space-y-3 text-[15px]" dir="auto">
        {paragraphs.map((p, i) => (
          <p key={i} className="m-0" data-testid="answer-text">
            {parseCitations(p).map((part, j) =>
              part.kind === 'text' ? (
                <span key={j}>{part.text}</span>
              ) : response.sources[part.n - 1] ? (
                <CitationChip
                  key={j}
                  n={part.n}
                  title={response.sources[part.n - 1]?.title}
                  onSelect={(n) => showEvidence(messageId, n)}
                />
              ) : (
                <span key={j}>[{part.n}]</span>
              ),
            )}
          </p>
        ))}
      </div>

      {removed > 0 && (
        <p
          lang={response.language}
          data-testid="uncertainty-note"
          className="mt-3 mb-0 flex items-start gap-2 rounded-lg bg-nei-bg px-3 py-2 text-sm text-nei"
        >
          <IconInfo size={16} className="mt-0.5 shrink-0" />
          <span>{UNCERTAINTY[response.language](removed)}</span>
        </p>
      )}

      {response.claims.length > 0 && (
        <div className="mt-3">
          <ClaimCheck claims={response.claims} sources={response.sources} />
        </div>
      )}

      <div className="mt-2 -mb-1 flex flex-wrap items-center gap-1">
        <TtsPlayer text={stripCitations(response.answer)} language={response.language} />
        <CopyButton text={stripCitations(response.answer)} />
        {response.sources.length > 0 && (
          <button
            type="button"
            className="btn btn-ghost px-2.5"
            data-testid="sources-button"
            onClick={() => showEvidence(messageId, null)}
          >
            <IconBook size={18} />
            {response.sources.length} source{response.sources.length === 1 ? '' : 's'}
          </button>
        )}
        <span className="ms-auto">
          <Meta config={configName} latency={response.latency_ms} />
        </span>
      </div>
    </div>
  );
}

function Meta({ config, latency }: { config?: string; latency: number }) {
  return (
    <span className="px-1 text-xs text-muted" data-testid="answer-meta">
      {config ? `${config} · ` : ''}
      {(latency / 1000).toFixed(1)} s
    </span>
  );
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const t = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(t);
  }, [copied]);

  return (
    <button
      type="button"
      className="btn btn-ghost px-2.5"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
        } catch {
          /* clipboard blocked */
        }
      }}
    >
      {copied ? <IconCheck size={18} /> : <IconCopy size={18} />}
      <span aria-live="polite">{copied ? 'Copied' : 'Copy'}</span>
    </button>
  );
}
