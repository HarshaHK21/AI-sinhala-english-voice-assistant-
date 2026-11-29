import { useEffect, useRef, type ReactNode } from 'react';

type Variant = 'drawer' | 'sheet' | 'modal' | 'fullscreen';

interface Props {
  open: boolean;
  onClose: () => void;
  variant: Variant;
  /** Accessible name (id of a heading inside, or a plain label). */
  labelledBy?: string;
  label?: string;
  children: ReactNode;
  testId?: string;
}

const VARIANT_CLASSES: Record<Variant, string> = {
  drawer:
    'm-0 h-dvh max-h-none w-[min(300px,86vw)] max-w-none border-e border-line bg-sidebar p-0 shadow-xl',
  sheet:
    'mx-0 mt-auto mb-0 max-h-[85dvh] w-full max-w-none rounded-t-2xl border-t border-line bg-panel p-0 shadow-xl',
  modal: 'm-auto w-[min(560px,92vw)] rounded-2xl border border-line bg-panel p-0 shadow-xl',
  fullscreen: 'm-0 h-dvh max-h-none w-full max-w-none bg-panel p-0',
};

/**
 * Native <dialog> opened with showModal(): focus trap, Escape to close, inert background,
 * and focus returns to the previously focused element when it closes.
 */
export function Dialog({ open, onClose, variant, labelledBy, label, children, testId }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) {
      returnFocus.current = document.activeElement as HTMLElement | null;
      el.showModal();
    } else if (!open && el.open) {
      el.close();
    }
  }, [open]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const handleClose = () => {
      onClose();
      const target = returnFocus.current;
      if (target && document.contains(target)) target.focus();
    };
    el.addEventListener('close', handleClose);
    return () => el.removeEventListener('close', handleClose);
  }, [onClose]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={labelledBy}
      aria-label={label}
      data-testid={testId}
      className={`${VARIANT_CLASSES[variant]} text-ink`}
      onClick={(e) => {
        // Click on the backdrop (outside the content box) closes the dialog.
        if (e.target === e.currentTarget) e.currentTarget.close();
      }}
    >
      {open ? children : null}
    </dialog>
  );
}
