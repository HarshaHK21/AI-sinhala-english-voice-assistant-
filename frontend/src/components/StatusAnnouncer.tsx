import { useChat } from '../hooks/useChat';

/** Visually hidden polite live region for short status updates ("Checking claims…"). */
export function StatusAnnouncer() {
  const { announcement } = useChat();
  return (
    <div aria-live="polite" aria-atomic="true" className="sr-only" data-testid="announcer">
      {announcement}
    </div>
  );
}
