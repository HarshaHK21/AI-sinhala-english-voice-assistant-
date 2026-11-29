import { useEffect, useId, useRef, useState } from 'react';
import { USE_MOCKS } from '../config';
import { useChat } from '../hooks/useChat';
import { useUi } from '../hooks/useUi';
import { isSinhala } from '../lib/sinhala';
import { ConfigSwitcher } from './ConfigSwitcher';
import { IconMenu, IconPanelRight, IconSettings } from './icons';
import { LanguageToggle } from './LanguageToggle';

interface Props {
  isDesktop: boolean;
  onOpenMenu: () => void;
}

export function ChatHeader({ isDesktop, onOpenMenu }: Props) {
  const { activeChat, settings, updateSettings } = useChat();
  const { evidenceOpen, setEvidenceOpen } = useUi();
  const title = activeChat?.title ?? 'New chat';

  return (
    <header className="border-b border-line bg-bg px-3 py-2 sm:px-5">
      <div className="flex min-h-12 items-center gap-2">
        {!isDesktop && (
          <button
            type="button"
            className="btn btn-ghost btn-icon -ms-1"
            onClick={onOpenMenu}
            aria-label="Open menu"
            data-testid="open-menu"
          >
            <IconMenu />
          </button>
        )}
        <h1
          className="min-w-0 flex-1 truncate text-lg font-semibold"
          lang={isSinhala(title) ? 'si' : undefined}
        >
          {title}
        </h1>
        {USE_MOCKS && (
          <span
            className="chip hidden border-dashed sm:inline-flex"
            title="Responses come from the mock API (sample data)"
          >
            Mock API · sample data
          </span>
        )}
        <SettingsMenu
          showResearchMode={settings.showResearchMode}
          onChange={(showResearchMode) => updateSettings({ showResearchMode })}
        />
        {isDesktop && (
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            aria-label={evidenceOpen ? 'Hide evidence panel' : 'Show evidence panel'}
            aria-expanded={evidenceOpen}
            aria-controls="evidence-panel"
            onClick={() => setEvidenceOpen(!evidenceOpen)}
          >
            <IconPanelRight />
          </button>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pb-1">
        {settings.showResearchMode && <ConfigSwitcher />}
        <LanguageToggle />
      </div>
    </header>
  );
}

function SettingsMenu({
  showResearchMode,
  onChange,
}: {
  showResearchMode: boolean;
  onChange: (v: boolean) => void;
}) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        className="btn btn-ghost btn-icon"
        aria-label="Settings"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((o) => !o)}
      >
        <IconSettings />
      </button>
      {open && (
        <div
          id={panelId}
          className="absolute end-0 top-full z-20 mt-1 w-64 rounded-xl border border-line bg-card p-3 shadow-lg"
        >
          <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3 text-sm">
            <span>
              <span className="block font-medium">Show research mode</span>
              <span className="block text-xs text-muted">E1–E4 configuration switcher</span>
            </span>
            <input
              type="checkbox"
              className="size-5 accent-primary"
              checked={showResearchMode}
              onChange={(e) => onChange(e.target.checked)}
            />
          </label>
        </div>
      )}
    </div>
  );
}
