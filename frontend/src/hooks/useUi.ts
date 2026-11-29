import { useContext } from 'react';
import { UiContext, type UiState } from '../context/chatContext';

export function useUi(): UiState {
  const ctx = useContext(UiContext);
  if (!ctx) throw new Error('useUi must be used inside <AppShell>');
  return ctx;
}
