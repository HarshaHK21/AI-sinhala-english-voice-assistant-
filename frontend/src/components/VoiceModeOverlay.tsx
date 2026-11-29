import { useCallback, useEffect, useRef, useState } from 'react';
import { postAsr } from '../api/client';
import { useChat } from '../hooks/useChat';
import { useRecorder, type RecorderStatus } from '../hooks/useRecorder';
import type { Lang } from '../types/api';
import { Dialog } from './Dialog';
import { ErrorBoundary } from './ErrorBoundary';
import { IconAlert, IconCheck, IconMic, IconRefresh, IconSend, IconStop, IconX } from './icons';
import { SegmentedControl } from './SegmentedControl';
import { Waveform } from './Waveform';

const MAX_SECONDS = 60;

interface Props {
  open: boolean;
  onClose: () => void;
  fullscreen: boolean;
  onTypeInstead: () => void;
}

export function VoiceModeOverlay({ open, onClose, fullscreen, onTypeInstead }: Props) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      variant={fullscreen ? 'fullscreen' : 'modal'}
      labelledBy="voice-heading"
      testId="voice-dialog"
    >
      <VoiceSession onClose={onClose} onTypeInstead={onTypeInstead} />
    </Dialog>
  );
}

type Phase = 'recording' | 'transcribing' | 'review' | 'sending';

const STEPS = ['Listening', 'Transcribing', 'Finding sources', 'Checking claims'] as const;

function VoiceSession({ onClose, onTypeInstead }: Omit<Props, 'open' | 'fullscreen'>) {
  const { send, isPending, settings } = useChat();
  const recorder = useRecorder();
  const { start, cancel } = recorder;
  const [lang, setLang] = useState<Lang>(settings.language === 'en' ? 'en' : 'si');
  const [phase, setPhase] = useState<Phase>('recording');
  const [transcript, setTranscript] = useState('');
  const [asrError, setAsrError] = useState<string | null>(null);
  const [seconds, setSeconds] = useState(0);
  const [claimStep, setClaimStep] = useState(false);
  const sawPending = useRef(false);
  const transcriptRef = useRef<HTMLTextAreaElement>(null);
  const asrAbort = useRef<AbortController | null>(null);

  // Start listening as soon as the dialog opens (the open click is the user gesture).
  // Deferred by a tick so React StrictMode's mount/unmount/mount in dev requests the mic once.
  useEffect(() => {
    const t = window.setTimeout(() => void start(), 0);
    return () => {
      window.clearTimeout(t);
      cancel();
      asrAbort.current?.abort();
    };
  }, [start, cancel]);

  const recording = recorder.status === 'recording';

  const stopRecorder = recorder.stop;
  const stopAndTranscribe = useCallback(async () => {
    const blob = await stopRecorder();
    if (!blob) return;
    setPhase('transcribing');
    setAsrError(null);
    const ctrl = new AbortController();
    asrAbort.current = ctrl;
    try {
      const res = await postAsr(blob, lang, ctrl.signal);
      setTranscript(res.transcript);
      setPhase('review');
    } catch {
      if (ctrl.signal.aborted) return;
      setAsrError("Couldn't convert your speech to text. Please try again.");
      setPhase('review');
    }
  }, [stopRecorder, lang]);

  // Elapsed-time display; auto-stop at the maximum length.
  const stopRef = useRef(stopAndTranscribe);
  useEffect(() => {
    stopRef.current = stopAndTranscribe;
  }, [stopAndTranscribe]);

  useEffect(() => {
    if (!recording) return;
    const startedAt = Date.now();
    const id = window.setInterval(() => {
      const s = Math.floor((Date.now() - startedAt) / 1000);
      setSeconds(s);
      if (s >= MAX_SECONDS) void stopRef.current();
    }, 1000);
    return () => window.clearInterval(id);
  }, [recording]);

  // Focus the editable transcript when it appears.
  useEffect(() => {
    if (phase === 'review' && !asrError) transcriptRef.current?.focus();
  }, [phase, asrError]);

  // While sending: advance the status steps, then close once the answer arrives.
  useEffect(() => {
    if (phase !== 'sending') return;
    if (isPending) sawPending.current = true;
    else if (sawPending.current) onClose();
  }, [phase, isPending, onClose]);

  useEffect(() => {
    if (phase !== 'sending' || settings.config !== 'E4') return;
    const t = window.setTimeout(() => setClaimStep(true), 350);
    return () => window.clearTimeout(t);
  }, [phase, settings.config]);

  function rerecord() {
    setTranscript('');
    setAsrError(null);
    setSeconds(0);
    setPhase('recording');
    void start();
  }

  function submit() {
    const text = transcript.trim();
    if (!text) return;
    setPhase('sending');
    send(text, { inputMode: 'voice', voiceLang: lang });
  }

  const steps = settings.config === 'E4' ? STEPS : STEPS.slice(0, 3);
  // Steps before `done` are complete; `current` is the active step (-1 while the user reviews
  // the transcript: nothing has been sent yet).
  const done = { recording: 0, transcribing: 1, review: 2, sending: claimStep ? 3 : 2 }[phase];
  const current = phase === 'review' ? -1 : done;
  const blocked = blockedMessage(recorder.status);

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2 border-b border-line px-4 py-3">
        <h2 id="voice-heading" className="m-0 flex-1 text-lg font-semibold">
          Voice mode
        </h2>
        <button
          type="button"
          className="btn btn-ghost btn-icon -me-2"
          onClick={onClose}
          aria-label="Close voice mode"
        >
          <IconX />
        </button>
      </div>

      <div className="flex flex-1 flex-col items-center gap-5 overflow-y-auto px-5 py-5">
        <SegmentedControl
          label="Speech language"
          options={[
            { value: 'si', label: 'සිංහල', lang: 'si' },
            { value: 'en', label: 'English' },
          ]}
          value={lang}
          onChange={setLang}
          testId="voice-language"
        />

        {blocked ? (
          <div
            role="alert"
            data-testid="voice-blocked"
            data-status={recorder.status}
            className="w-full rounded-xl border border-nei/30 bg-nei-bg p-4 text-sm"
          >
            <p className="m-0 flex items-center gap-2 font-semibold text-nei">
              <IconAlert size={18} />
              {blocked.title}
            </p>
            <p className="mt-1.5 mb-3 text-ink">{blocked.body}</p>
            <div className="flex flex-wrap gap-2">
              {blocked.canRetry && (
                <button type="button" className="btn btn-outline" onClick={() => void start()}>
                  <IconRefresh size={16} />
                  Try again
                </button>
              )}
              <button type="button" className="btn btn-primary" onClick={onTypeInstead}>
                Type your question instead
              </button>
            </div>
          </div>
        ) : (
          <>
            <ol
              className="m-0 flex w-full flex-wrap justify-center gap-x-4 gap-y-1 p-0"
              aria-label="Progress"
            >
              {steps.map((label, i) => {
                const state = i < done ? 'done' : i === current ? 'current' : 'todo';
                return (
                  <li
                    key={label}
                    data-testid="voice-step"
                    data-state={state}
                    aria-current={state === 'current' ? 'step' : undefined}
                    className={`flex list-none items-center gap-1.5 text-sm ${
                      state === 'current'
                        ? 'font-semibold text-primary'
                        : state === 'done'
                          ? 'text-ink'
                          : 'text-muted'
                    }`}
                  >
                    <span
                      className={`grid size-5 place-items-center rounded-full border text-[11px] ${
                        state === 'done'
                          ? 'border-primary bg-primary text-white'
                          : state === 'current'
                            ? 'border-primary text-primary'
                            : 'border-line-strong'
                      }`}
                      aria-hidden="true"
                    >
                      {state === 'done' ? <IconCheck size={12} /> : i + 1}
                    </span>
                    {label}
                  </li>
                );
              })}
            </ol>

            {(phase === 'recording' || phase === 'transcribing') && (
              <div className="flex w-full flex-col items-center gap-3">
                <ErrorBoundary fallback={null}>
                  <Waveform analyser={recorder.analyser} active={recording} />
                </ErrorBoundary>
                <p role="status" className="m-0 text-sm text-muted" data-testid="voice-status">
                  {recorder.status === 'requesting'
                    ? 'Waiting for microphone permission…'
                    : phase === 'transcribing'
                      ? 'Transcribing…'
                      : recording
                        ? `Listening… ${formatTime(seconds)}`
                        : 'Starting…'}
                </p>
                {phase === 'recording' && (
                  <button
                    type="button"
                    className="btn btn-primary size-16 rounded-full"
                    onClick={() => void stopAndTranscribe()}
                    disabled={!recording}
                    aria-label="Stop recording"
                    data-testid="voice-stop"
                  >
                    <IconStop size={26} />
                  </button>
                )}
              </div>
            )}

            {(phase === 'review' || phase === 'sending') && (
              <div className="flex w-full flex-col gap-2">
                {asrError ? (
                  <p role="alert" className="m-0 rounded-lg bg-refuted-bg p-3 text-sm text-refuted">
                    {asrError}
                  </p>
                ) : (
                  <>
                    <label htmlFor="voice-transcript" className="text-sm font-medium">
                      Transcript{' '}
                      <span className="font-normal text-muted">
                        · check names and fix any mistakes before sending
                      </span>
                    </label>
                    <textarea
                      id="voice-transcript"
                      ref={transcriptRef}
                      data-testid="voice-transcript"
                      lang={lang}
                      value={transcript}
                      onChange={(e) => setTranscript(e.target.value)}
                      readOnly={phase === 'sending'}
                      rows={3}
                      className="text-wrap-safe w-full resize-y rounded-xl border border-line-strong bg-card p-3 text-[15px]"
                    />
                  </>
                )}
                <div className="flex flex-wrap justify-end gap-2">
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={rerecord}
                    disabled={phase === 'sending'}
                  >
                    <IconMic size={18} />
                    Record again
                  </button>
                  {!asrError && (
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={submit}
                      disabled={!transcript.trim() || phase === 'sending'}
                      data-testid="voice-send"
                    >
                      <IconSend size={18} />
                      {phase === 'sending' ? 'Sending…' : 'Send question'}
                    </button>
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      <div className="flex flex-col items-center gap-2 border-t border-line px-4 py-3">
        <button
          type="button"
          className="btn btn-ghost"
          onClick={onClose}
          data-testid="voice-cancel"
        >
          Cancel
        </button>
        <p className="m-0 text-center text-xs text-muted">
          Your voice is sent to a speech service to convert it to text. Nothing is recorded until
          you open voice mode.
        </p>
      </div>
    </div>
  );
}

function formatTime(s: number): string {
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function blockedMessage(
  status: RecorderStatus,
): { title: string; body: string; canRetry: boolean } | null {
  switch (status) {
    case 'denied':
      return {
        title: 'Microphone access is blocked',
        body: 'Allow microphone access for this site in your browser settings (the icon next to the address bar), then try again.',
        canRetry: true,
      };
    case 'no-device':
      return {
        title: 'No microphone found',
        body: 'Connect a microphone and try again, or type your question.',
        canRetry: true,
      };
    case 'busy':
      return {
        title: 'The microphone is in use',
        body: 'Another app may be using the microphone. Close it and try again.',
        canRetry: true,
      };
    case 'unsupported':
      return {
        title: 'Voice input is not supported in this browser',
        body: 'Use a recent version of Chrome, Edge, Firefox or Safari, or type your question.',
        canRetry: false,
      };
    case 'error':
      return {
        title: 'Voice input could not start',
        body: 'Something went wrong while starting the microphone.',
        canRetry: true,
      };
    default:
      return null;
  }
}
