import { AppShell } from './components/AppShell';
import { ChatProvider } from './context/ChatProvider';

export default function App() {
  return (
    <ChatProvider>
      <AppShell />
    </ChatProvider>
  );
}
