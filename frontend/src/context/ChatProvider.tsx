import type { ReactNode } from 'react';
import { useChatController } from '../hooks/useChat';
import { ChatContext } from './chatContext';

export function ChatProvider({ children }: { children: ReactNode }) {
  const controller = useChatController();
  return <ChatContext.Provider value={controller}>{children}</ChatContext.Provider>;
}
