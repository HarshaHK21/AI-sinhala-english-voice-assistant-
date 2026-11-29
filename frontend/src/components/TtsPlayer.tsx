import { useTts } from '../hooks/useTts';
import type { Lang } from '../types/api';
import { IconStop, IconVolume } from './icons';

interface Props {
  text: string;
  language: Lang;
}

/** "Listen" action: fetches /api/tts audio and plays it. */
export function TtsPlayer({ text, language }: Props) {
  const { state, play, stop } = useTts();
  const active = state === 'loading' || state === 'playing';

  return (
    <>
      <button
        type="button"
        className="btn btn-ghost min-h-11 px-2.5"
        aria-pressed={active}
        data-testid="tts-button"
        data-state={state}
        onClick={() => (active ? stop() : void play(text, language))}
      >
        {active ? <IconStop size={16} /> : <IconVolume size={18} />}
        {state === 'loading' ? 'Loading…' : state === 'playing' ? 'Stop' : 'Listen'}
      </button>
      {state === 'error' && (
        <span role="status" className="text-xs text-refuted">
          Audio unavailable
        </span>
      )}
    </>
  );
}
