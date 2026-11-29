import { forwardRef } from 'react';
import { LANG_NAMES } from '../lib/sinhala';
import type { Source } from '../types/api';
import { IconExternal } from './icons';

interface Props {
  source: Source;
  n: number;
  domId: string;
  highlighted: boolean;
}

export const SourceCard = forwardRef<HTMLElement, Props>(function SourceCard(
  { source, n, domId, highlighted },
  ref,
) {
  const titleId = `${domId}-title`;
  return (
    <article
      ref={ref}
      id={domId}
      tabIndex={-1}
      aria-labelledby={titleId}
      data-testid="source-card"
      data-source={n}
      data-used={source.used}
      data-highlighted={highlighted}
      className={`scroll-mt-4 rounded-xl border p-3 transition-[box-shadow,background-color] duration-300 ${
        source.used ? 'border-line bg-card' : 'border-dashed border-line-strong bg-panel'
      } ${highlighted ? 'bg-primary-tint ring-2 ring-primary' : ''}`}
    >
      <div className="flex items-start gap-2.5">
        <span
          className={`grid size-6 shrink-0 place-items-center rounded-md text-xs font-semibold ${
            source.used ? 'bg-primary text-white' : 'border border-line-strong text-muted'
          }`}
          aria-hidden="true"
        >
          {n}
        </span>
        <div className="min-w-0 flex-1">
          <h3
            id={titleId}
            lang={source.language}
            className={`text-wrap-safe m-0 font-sans text-sm font-semibold ${source.used ? '' : 'text-muted'}`}
          >
            <span className="sr-only">Source {n}: </span>
            {source.title}
          </h3>
          <p className="text-wrap-safe m-0 text-xs text-muted">
            <span lang={source.institution.match(/[඀-෿]/) ? 'si' : undefined}>
              {source.institution}
            </span>{' '}
            · <span lang={source.language}>{LANG_NAMES[source.language].native}</span>
          </p>
        </div>
      </div>

      <p
        lang={source.language}
        className={`text-wrap-safe mt-2 mb-0 text-sm ${source.used ? 'text-ink' : 'text-muted'}`}
      >
        {source.excerpt}
      </p>

      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
        {!source.used && <span className="chip border-dashed">Retrieved · not used</span>}
        {source.dense_rank !== undefined && (
          <span className="chip" data-testid="dense-rank">
            Dense rank {source.dense_rank}
          </span>
        )}
        {source.bm25_rank !== undefined && (
          <span className="chip" data-testid="bm25-rank">
            BM25 rank {source.bm25_rank}
          </span>
        )}
        {source.url && (
          <a
            href={source.url}
            target="_blank"
            rel="noreferrer noopener"
            className="ms-auto inline-flex min-h-8 items-center gap-1 rounded px-1 text-xs font-medium text-primary underline-offset-2 hover:underline"
          >
            View source
            <IconExternal size={14} />
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        )}
      </div>
    </article>
  );
});
