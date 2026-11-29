import { LANG_NAMES } from '../lib/sinhala';
import type { UserMessage as UserMsg } from '../types/chat';
import { IconMic } from './icons';

export function UserMessage({ message }: { message: UserMsg }) {
  const voiceLang = message.voiceLang ?? message.lang;
  return (
    <div className="flex flex-col items-end gap-1" data-testid="user-message">
      {message.inputMode === 'voice' && (
        <span className="flex items-center gap-1 text-xs text-muted" data-testid="voice-label">
          <IconMic size={13} />
          Voice ·{' '}
          <span lang={voiceLang === 'si' ? 'si' : undefined}>{LANG_NAMES[voiceLang].native}</span>
        </span>
      )}
      <p
        lang={message.lang}
        dir="auto"
        data-testid="user-text"
        className="text-wrap-safe m-0 max-w-[85%] rounded-2xl rounded-ee-md bg-primary px-4 py-2.5 text-[15px] whitespace-pre-wrap text-white sm:max-w-[36rem]"
      >
        {message.text}
      </p>
    </div>
  );
}
