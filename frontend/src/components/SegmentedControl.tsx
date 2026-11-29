import { useId, useRef, type KeyboardEvent } from 'react';

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
  /** Accessible description (e.g. full config name). */
  description?: string;
  lang?: string;
}

interface Props<T extends string> {
  label: string;
  /** Visually hide the group label. */
  hideLabel?: boolean;
  options: SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  testId?: string;
}

/** Radio-group semantics with roving tabindex and arrow-key navigation. */
export function SegmentedControl<T extends string>({
  label,
  hideLabel,
  options,
  value,
  onChange,
  testId,
}: Props<T>) {
  const labelId = useId();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  function onKeyDown(e: KeyboardEvent<HTMLButtonElement>, index: number) {
    const keys: Record<string, number> = {
      ArrowRight: 1,
      ArrowDown: 1,
      ArrowLeft: -1,
      ArrowUp: -1,
    };
    let next: number | null = null;
    if (e.key in keys) next = (index + (keys[e.key] ?? 0) + options.length) % options.length;
    if (e.key === 'Home') next = 0;
    if (e.key === 'End') next = options.length - 1;
    if (next === null) return;
    e.preventDefault();
    const opt = options[next];
    if (!opt) return;
    onChange(opt.value);
    refs.current[next]?.focus();
  }

  return (
    <div className="flex items-center gap-2">
      <span id={labelId} className={hideLabel ? 'sr-only' : 'text-xs font-medium text-muted'}>
        {label}
      </span>
      <div
        role="radiogroup"
        aria-labelledby={labelId}
        data-testid={testId}
        className="inline-flex rounded-lg border border-line-strong bg-card p-0.5"
      >
        {options.map((opt, i) => {
          const checked = opt.value === value;
          return (
            <button
              key={opt.value}
              ref={(el) => {
                refs.current[i] = el;
              }}
              type="button"
              role="radio"
              aria-checked={checked}
              tabIndex={checked ? 0 : -1}
              title={opt.description}
              aria-description={opt.description}
              lang={opt.lang}
              onClick={() => onChange(opt.value)}
              onKeyDown={(e) => onKeyDown(e, i)}
              className={`min-h-10 min-w-11 cursor-pointer rounded-md px-2.5 text-sm font-medium transition-colors ${
                checked ? 'bg-primary text-white' : 'text-ink hover:bg-primary-tint'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
