import { useId, useState } from 'react';
import { isSinhala } from '../lib/sinhala';
import type { Claim, Source } from '../types/api';
import { claimSummary } from '../lib/claims';
import { ClaimBadge } from './ClaimBadge';
import { IconChevronDown } from './icons';

interface Props {
  claims: Claim[];
  sources: Source[];
}

export function ClaimCheck({ claims, sources }: Props) {
  const [open, setOpen] = useState(true);
  const listId = useId();

  return (
    <section className="rounded-xl border border-line bg-panel" data-testid="claim-check">
      <h3 className="m-0">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={listId}
          onClick={() => setOpen((o) => !o)}
          className="flex min-h-11 w-full cursor-pointer items-center gap-2 rounded-xl px-3 text-start"
        >
          <span className="font-sans text-sm font-semibold whitespace-nowrap">Claim check</span>
          <span className="text-sm text-muted" data-testid="claim-summary">
            {claimSummary(claims)}
          </span>
          <IconChevronDown
            size={18}
            className={`ms-auto text-muted transition-transform ${open ? 'rotate-180' : ''}`}
          />
        </button>
      </h3>
      <ul
        id={listId}
        hidden={!open}
        className="flex flex-col gap-2 border-t border-line px-3 py-2.5"
      >
        {claims.map((claim, i) => {
          const removed = claim.label !== 'SUPPORTED';
          const refs = claim.source_ids
            .map((id) => sources.findIndex((s) => s.id === id) + 1)
            .filter((n) => n > 0);
          return (
            <li
              key={i}
              data-testid="claim-row"
              data-label={claim.label}
              className="flex flex-col items-start gap-1 sm:flex-row sm:gap-2.5"
            >
              <ClaimBadge label={claim.label} />
              <p
                lang={isSinhala(claim.text) ? 'si' : undefined}
                className={`text-wrap-safe m-0 text-sm ${removed ? 'text-muted line-through' : ''}`}
              >
                {removed && <span className="sr-only">Removed from answer: </span>}
                {claim.text}
                {refs.length > 0 && (
                  <span className="ms-1.5 text-xs text-muted no-underline">
                    (source{refs.length > 1 ? 's' : ''} {refs.join(', ')})
                  </span>
                )}
              </p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
