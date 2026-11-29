import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { USE_MOCKS } from './config';
import './index.css';

async function enableMocking(): Promise<void> {
  // Inline env check (not USE_MOCKS) so production builds drop the MSW chunk entirely.
  if (import.meta.env.PROD && import.meta.env.VITE_USE_MOCKS !== 'true') return;
  if (!USE_MOCKS) return;
  const { worker } = await import('./mocks/browser');
  await worker.start({ onUnhandledFrame: 'bypass', quiet: true });
}

enableMocking()
  .catch((err: unknown) => {
    // Service workers can be blocked (e.g. in Playwright); the app still renders.
    console.warn('[mocks] MSW worker not started:', err);
  })
  .finally(() => {
    createRoot(document.getElementById('root')!).render(
      <StrictMode>
        <App />
      </StrictMode>,
    );
  });
