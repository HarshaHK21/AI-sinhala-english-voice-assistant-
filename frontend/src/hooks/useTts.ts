import { useCallback, useEffect, useRef, useState } from 'react';
import { postTts } from '../api/client';
import type { Lang } from '../types/api';

export type TtsState = 'idle' | 'loading' | 'playing' | 'error';

/** Only one answer plays at a time across the app. */
let stopCurrent: (() => void) | null = null;

export function useTts() {
  const [state, setState] = useState<TtsState>('idle');
  const cleanup = useRef<(() => void) | null>(null);

  const stop = useCallback(() => {
    cleanup.current?.();
    cleanup.current = null;
    setState('idle');
  }, []);

  useEffect(() => () => cleanup.current?.(), []);

  const play = useCallback(async (text: string, language: Lang) => {
    stopCurrent?.();
    const ctrl = new AbortController();
    let audio: HTMLAudioElement | null = null;
    let url: string | null = null;

    const dispose = () => {
      ctrl.abort();
      if (audio) {
        audio.pause();
        audio.src = '';
      }
      if (url) URL.revokeObjectURL(url);
      if (stopCurrent === dispose) stopCurrent = null;
    };
    cleanup.current = dispose;
    stopCurrent = () => {
      dispose();
      setState('idle');
    };

    setState('loading');
    try {
      const blob = await postTts({ text, language }, ctrl.signal);
      url = URL.createObjectURL(blob);
      audio = new Audio(url);
      audio.addEventListener('ended', () => {
        dispose();
        setState('idle');
      });
      await audio.play();
      setState('playing');
    } catch (err) {
      if (ctrl.signal.aborted) return;
      console.warn('[tts] playback failed', err);
      dispose();
      setState('error');
    }
  }, []);

  return { state, play, stop };
}
