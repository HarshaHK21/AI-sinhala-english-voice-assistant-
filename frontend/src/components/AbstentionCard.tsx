import type { Lang } from '../types/api';
import { IconAlert } from './icons';

const HINT: Record<Lang, string> = {
  si: 'ස්ථානයක්, රජෙකු හෝ කාල පරිච්ඡේදයක් සඳහන් කරමින් ප්‍රශ්නය වෙනත් ආකාරයකින් අසා බලන්න.',
  en: 'Try rephrasing, or ask about a specific site, ruler or period covered by the curated sources.',
};

interface Props {
  message: string;
  language: Lang;
}

export function AbstentionCard({ message, language }: Props) {
  return (
    <div
      data-testid="abstention-card"
      className="rounded-2xl border-2 border-dashed border-abstain-line bg-card p-4"
    >
      <span className="inline-flex items-center gap-1.5 rounded-full bg-nei-bg px-2.5 py-1 text-xs font-semibold text-nei">
        <IconAlert size={14} />
        Answer withheld · no supporting source
      </span>
      <p lang={language} className="text-wrap-safe mt-3 mb-2 text-[15px]">
        {message}
      </p>
      <p lang={language} className="text-wrap-safe m-0 text-sm text-muted">
        {HINT[language]}
      </p>
    </div>
  );
}
