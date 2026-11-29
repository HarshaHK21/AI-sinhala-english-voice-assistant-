import { useCallback, useMemo, useState } from 'react';
import { UiContext, type EvidenceTarget, type UiState } from '../context/chatContext';
import { useChat } from '../hooks/useChat';
import { useIsDesktop, useIsMobile, useOnline } from '../hooks/useMediaQuery';
import type { AssistantMessage } from '../types/chat';
import { ChatHeader } from './ChatHeader';
import { Composer } from './Composer';
import { Dialog } from './Dialog';
import { ErrorBanner } from './ErrorBanner';
import { EvidencePanel } from './EvidencePanel';
import { IconWifiOff } from './icons';
import { MessageList } from './MessageList';
import { Sidebar } from './Sidebar';
import { StatusAnnouncer } from './StatusAnnouncer';
import { VoiceModeOverlay } from './VoiceModeOverlay';

export function AppShell() {
  const { activeChat } = useChat();
  const isDesktop = useIsDesktop();
  const isMobile = useIsMobile();
  const online = useOnline();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [evidenceOpen, setEvidenceOpen] = useState(true);
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [evidence, setEvidence] = useState<EvidenceTarget | null>(null);

  const showEvidence = useCallback(
    (messageId: string, highlight: number | null = null) => {
      setEvidence({ messageId, highlight, nonce: Date.now() });
      if (isDesktop) setEvidenceOpen(true);
      else setSheetOpen(true);
    },
    [isDesktop],
  );

  const ui = useMemo<UiState>(
    () => ({
      evidence,
      showEvidence,
      evidenceOpen,
      setEvidenceOpen,
      openVoice: () => setVoiceOpen(true),
    }),
    [evidence, showEvidence, evidenceOpen],
  );

  // Evidence for the selected message, else the latest assistant message in this chat.
  const evidenceMessage = useMemo<AssistantMessage | null>(() => {
    const assistants = (activeChat?.messages ?? []).filter(
      (m): m is AssistantMessage => m.role === 'assistant',
    );
    return assistants.find((m) => m.id === evidence?.messageId) ?? assistants.at(-1) ?? null;
  }, [activeChat, evidence]);

  const closeDrawer = useCallback(() => setDrawerOpen(false), []);
  const closeSheet = useCallback(() => setSheetOpen(false), []);
  const closeVoice = useCallback(() => setVoiceOpen(false), []);
  const typeInstead = useCallback(() => {
    setVoiceOpen(false);
    requestAnimationFrame(() => document.getElementById('composer-input')?.focus());
  }, []);

  return (
    <UiContext.Provider value={ui}>
      <a
        href="#composer-input"
        className="sr-only-focusable fixed start-2 top-2 z-50 rounded-lg bg-primary px-3 py-2 text-white"
      >
        Skip to question box
      </a>
      <div className="flex h-dvh overflow-hidden">
        {isDesktop && (
          <aside
            aria-label="Chats"
            className="w-[260px] shrink-0 border-e border-line bg-sidebar"
            data-testid="sidebar"
          >
            <Sidebar />
          </aside>
        )}

        <main className="flex min-w-0 flex-1 flex-col">
          <ChatHeader isDesktop={isDesktop} onOpenMenu={() => setDrawerOpen(true)} />
          {!online && (
            <div className="px-3 pt-3 sm:px-6">
              <div className="mx-auto max-w-3xl">
                <ErrorBanner
                  role="status"
                  testId="offline-banner"
                  icon={<IconWifiOff size={18} />}
                  title="You're offline"
                >
                  Questions can't be sent until your connection is back.
                </ErrorBanner>
              </div>
            </div>
          )}
          <MessageList />
          <Composer isMobile={isMobile} />
        </main>

        {isDesktop && evidenceOpen && (
          <aside
            id="evidence-panel"
            aria-labelledby="evidence-heading"
            className="w-[360px] shrink-0 border-s border-line bg-panel"
          >
            <EvidencePanel
              message={evidenceMessage}
              target={evidence}
              onClose={() => setEvidenceOpen(false)}
              closeLabel="Collapse evidence panel"
            />
          </aside>
        )}
      </div>

      {!isDesktop && (
        <>
          <Dialog
            open={drawerOpen}
            onClose={closeDrawer}
            variant="drawer"
            label="Menu"
            testId="drawer"
          >
            <Sidebar onNavigate={closeDrawer} onClose={closeDrawer} />
          </Dialog>
          <Dialog
            open={sheetOpen}
            onClose={closeSheet}
            variant="sheet"
            labelledBy="evidence-sheet-heading"
            testId="evidence-sheet"
          >
            <div className="flex max-h-[85dvh] flex-col">
              <div
                className="mx-auto mt-2 h-1 w-10 rounded-full bg-line-strong/50"
                aria-hidden="true"
              />
              <EvidencePanel
                message={evidenceMessage}
                target={evidence}
                onClose={closeSheet}
                headingId="evidence-sheet-heading"
              />
            </div>
          </Dialog>
        </>
      )}

      <VoiceModeOverlay
        open={voiceOpen}
        onClose={closeVoice}
        fullscreen={isMobile}
        onTypeInstead={typeInstead}
      />
      <StatusAnnouncer />
    </UiContext.Provider>
  );
}
