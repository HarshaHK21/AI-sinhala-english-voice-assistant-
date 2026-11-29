import type { ClaimLabel } from '../types/api';
import { IconCheckCircle, IconHelpCircle, IconXCircle } from './icons';

const STYLES: Record<
  ClaimLabel,
  { text: string; className: string; Icon: typeof IconCheckCircle }
> = {
  SUPPORTED: {
    text: 'Supported',
    className: 'bg-supported-bg text-supported',
    Icon: IconCheckCircle,
  },
  NEI: { text: 'Not enough evidence', className: 'bg-nei-bg text-nei', Icon: IconHelpCircle },
  REFUTED: { text: 'Refuted', className: 'bg-refuted-bg text-refuted', Icon: IconXCircle },
};

/** Claim label badge: always icon + text, never colour alone. */
export function ClaimBadge({ label }: { label: ClaimLabel }) {
  const { text, className, Icon } = STYLES[label];
  return (
    <span
      data-testid="claim-badge"
      data-label={label}
      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold whitespace-nowrap ${className}`}
    >
      <Icon size={14} />
      {text}
    </span>
  );
}
