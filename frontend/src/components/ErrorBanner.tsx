import type { ReactNode } from 'react';
import { IconAlert, IconRefresh } from './icons';

interface Props {
  title: string;
  children?: ReactNode;
  onRetry?: () => void;
  icon?: ReactNode;
  /** "alert" interrupts screen readers; "status" is polite. */
  role?: 'alert' | 'status';
  testId?: string;
}

export function ErrorBanner({ title, children, onRetry, icon, role = 'alert', testId }: Props) {
  return (
    <div
      role={role}
      data-testid={testId ?? 'error-banner'}
      className="flex flex-wrap items-center gap-3 rounded-xl border border-refuted/30 bg-refuted-bg px-3 py-2.5 text-sm text-refuted"
    >
      <span className="shrink-0">{icon ?? <IconAlert size={18} />}</span>
      <div className="min-w-0 flex-1">
        <p className="m-0 font-semibold">{title}</p>
        {children && <p className="m-0 text-ink">{children}</p>}
      </div>
      {onRetry && (
        <button type="button" className="btn btn-outline min-h-10" onClick={onRetry}>
          <IconRefresh size={16} />
          Retry
        </button>
      )}
    </div>
  );
}
