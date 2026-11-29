import { AppShell } from './components/AppShell';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ChatProvider } from './context/ChatProvider';

export default function App() {
  return (
    <ErrorBoundary>
      <ChatProvider>
        <AppShell />
      </ChatProvider>
    </ErrorBoundary>
  );
}
