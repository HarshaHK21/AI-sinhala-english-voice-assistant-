import { useCallback, useEffect, useRef, useState } from 'react';

export type RecorderStatus =
  | 'idle'
  | 'requesting'
  | 'recording'
  | 'stopped'
  | 'denied'
  | 'no-device'
  | 'busy'
  | 'unsupported'
  | 'error';

/** Preferred containers, in order. Safari/iOS only records audio/mp4. */
const MIME_CANDIDATES = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'];

export function isRecordingSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    !!navigator.mediaDevices?.getUserMedia &&
    typeof window.MediaRecorder !== 'undefined'
  );
}

function pickMimeType(): string | undefined {
  return MIME_CANDIDATES.find((t) => MediaRecorder.isTypeSupported(t));
}

function statusForError(err: unknown): RecorderStatus {
  const name = err instanceof DOMException ? err.name : '';
  if (name === 'NotAllowedError' || name === 'SecurityError') return 'denied';
  if (name === 'NotFoundError' || name === 'OverconstrainedError') return 'no-device';
  if (name === 'NotReadableError' || name === 'AbortError') return 'busy';
  return 'error';
}

/**
 * MediaRecorder + Web Audio analyser for the level meter.
 * Always releases the microphone (track.stop()) on stop, cancel and unmount.
 */
export function useRecorder() {
  const [status, setStatus] = useState<RecorderStatus>(() =>
    isRecordingSupported() ? 'idle' : 'unsupported',
  );
  const [analyser, setAnalyser] = useState<AnalyserNode | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const audioCtx = useRef<AudioContext | null>(null);
  const chunks = useRef<Blob[]>([]);
  /** Bumped on cancel/unmount so a late getUserMedia() result is discarded. */
  const session = useRef(0);

  const release = useCallback(() => {
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    void audioCtx.current?.close().catch(() => undefined);
    audioCtx.current = null;
    setAnalyser(null);
  }, []);

  const start = useCallback(async () => {
    if (!isRecordingSupported()) {
      setStatus('unsupported');
      return;
    }
    const mySession = ++session.current;
    setStatus('requesting');
    try {
      const media = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true },
      });
      if (mySession !== session.current) {
        media.getTracks().forEach((t) => t.stop());
        return;
      }
      stream.current = media;

      const mimeType = pickMimeType();
      const rec = new MediaRecorder(media, {
        ...(mimeType ? { mimeType } : {}),
        // 32 kbps Opus is plenty for speech recognition and keeps uploads small.
        audioBitsPerSecond: 32_000,
      });
      chunks.current = [];
      rec.addEventListener('dataavailable', (e) => {
        if (e.data.size > 0) chunks.current.push(e.data);
      });
      recorder.current = rec;
      rec.start(250);

      try {
        const ctx = new AudioContext();
        await ctx.resume();
        const node = ctx.createAnalyser();
        node.fftSize = 256;
        ctx.createMediaStreamSource(media).connect(node);
        audioCtx.current = ctx;
        setAnalyser(node);
      } catch {
        /* level meter is optional */
      }
      setStatus('recording');
    } catch (err) {
      if (mySession !== session.current) return;
      release();
      setStatus(statusForError(err));
    }
  }, [release]);

  /** Stop recording and resolve with the recorded audio. */
  const stop = useCallback((): Promise<Blob | null> => {
    const rec = recorder.current;
    if (!rec || rec.state === 'inactive') {
      release();
      return Promise.resolve(null);
    }
    return new Promise((resolve) => {
      rec.addEventListener(
        'stop',
        () => {
          const blob = new Blob(chunks.current, { type: rec.mimeType || 'audio/webm' });
          chunks.current = [];
          recorder.current = null;
          release();
          setStatus('stopped');
          resolve(blob);
        },
        { once: true },
      );
      rec.stop();
    });
  }, [release]);

  /** Discard the recording and release the microphone. */
  const cancel = useCallback(() => {
    session.current++;
    const rec = recorder.current;
    recorder.current = null;
    chunks.current = [];
    if (rec && rec.state !== 'inactive') rec.stop();
    release();
    setStatus(isRecordingSupported() ? 'idle' : 'unsupported');
  }, [release]);

  useEffect(
    () => () => {
      session.current++;
      if (recorder.current?.state === 'recording') recorder.current.stop();
      stream.current?.getTracks().forEach((t) => t.stop());
      void audioCtx.current?.close().catch(() => undefined);
    },
    [],
  );

  return { status, analyser, start, stop, cancel };
}
