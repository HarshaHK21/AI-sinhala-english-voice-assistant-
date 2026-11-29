interface Props {
  n: number;
  title?: string;
  onSelect: (n: number) => void;
}

/** Inline [n] citation. Scrolls to and highlights source n in the evidence panel. */
export function CitationChip({ n, title, onSelect }: Props) {
  return (
    <button
      type="button"
      data-testid="citation-chip"
      data-source={n}
      aria-label={`Source ${n}${title ? `: ${title}` : ''}`}
      onClick={() => onSelect(n)}
      className="mx-0.5 inline-flex h-5 min-w-5 cursor-pointer items-center justify-center rounded border border-primary/30 bg-primary-tint px-1 align-[0.15em] font-sans text-[11px] leading-none font-semibold text-primary hover:bg-primary hover:text-white"
    >
      {n}
    </button>
  );
}
