'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { chatErrorCode, chatErrorStatus } from '@/services/notebookChat.service';
import { TranscriptionService } from '@/services/transcription.service';
import { MAX_RECORDING_SECONDS, type Transcription } from '@/types/transcription';
import { toSpeechWav } from '@/utils/speechWav';

const POLL_INTERVAL_MS = 700;
const POLL_TIMEOUT_MS = 90_000;
/** Shorter than this is a slipped click, not speech. */
const MIN_RECORDING_MS = 400;

const NO_SPEECH = 'No speech was heard. Check your microphone and try again.';
const TOO_SHORT = 'That recording was too short. Press Done once you’ve finished speaking.';
const FAILED = 'Couldn’t turn that recording into text. Please try again.';

export type VoiceInputPhase =
  | 'idle'
  /** The browser is asking for the microphone. */
  | 'starting'
  | 'recording'
  | 'transcribing';

export interface VoiceInput {
  /** This browser can record; false until mounted. */
  readonly supported: boolean;
  readonly phase: VoiceInputPhase;
  /** Length of the recording so far. */
  readonly seconds: number;
  /** Why the last recording gave no text, if it did not. */
  readonly notice: string | null;
  readonly start: () => void;
  /** End the recording and transcribe it. */
  readonly finish: () => void;
  /** Drop the recording, or the transcript being waited for. */
  readonly cancel: () => void;
}

interface UseVoiceInputOptions {
  /**
   * What the words are for: the open chat. A recording is dropped when this
   * changes, so it can never land in another chat's draft.
   */
  readonly sessionKey: string | null;
  readonly onText: (text: string) => void;
}

/** One recording, from the microphone prompt to its text. */
interface Run {
  cancelled: boolean;
  stream?: MediaStream;
  recorder?: MediaRecorder;
  timer?: ReturnType<typeof setInterval>;
}

/** Turns the microphone off; safe to call twice. */
function release(run: Run) {
  clearInterval(run.timer);
  run.stream?.getTracks().forEach((track) => track.stop());
}

function microphoneNotice(error: unknown): string {
  const name = error instanceof DOMException ? error.name : '';
  if (name === 'NotAllowedError') {
    return 'Microphone access is blocked. Allow it in your browser’s site settings to speak your message.';
  }
  if (name === 'NotFoundError') return 'No microphone was found.';
  return 'The microphone couldn’t be started. Another app may be using it.';
}

function transcriptionNotice(error: unknown): string {
  const status = chatErrorStatus(error);
  if (status === 429) {
    return chatErrorCode(error) === 'usage_limit_exceeded'
      ? 'You’ve used today’s assistant budget, so voice input is off until it resets. You can still type.'
      : 'You’ve made a lot of recordings in a short time. Try again later.';
  }
  return FAILED;
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Asks again until `transcription` is done; null when the run is cancelled first. */
async function settled(
  run: Run,
  transcription: Transcription,
  deadline: number
): Promise<Transcription | null> {
  if (transcription.status !== 'pending') return transcription;
  if (Date.now() > deadline) throw new Error('Transcription timed out');
  await wait(POLL_INTERVAL_MS);
  if (run.cancelled) return null;
  return settled(run, await TranscriptionService.get(transcription.id), deadline);
}

/** The words in `recording`, or null when the run is cancelled first. */
async function transcribe(run: Run, recording: Blob): Promise<string | null> {
  const wav = await toSpeechWav(recording, MAX_RECORDING_SECONDS);
  if (run.cancelled) return null;
  const created = await TranscriptionService.create(wav);
  const transcription = await settled(run, created, Date.now() + POLL_TIMEOUT_MS);
  if (transcription == null) return null;
  if (transcription.status === 'failed') throw new Error('Transcription failed');
  return transcription.text ?? '';
}

/** Records the microphone and hands back what was said as text. */
export function useVoiceInput({ sessionKey, onText }: UseVoiceInputOptions): VoiceInput {
  const [supported, setSupported] = useState(false);
  const [phase, setPhase] = useState<VoiceInputPhase>('idle');
  const [seconds, setSeconds] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);
  const runRef = useRef<Run | null>(null);
  const onTextRef = useRef(onText);
  onTextRef.current = onText;

  useEffect(() => {
    setSupported(
      typeof MediaRecorder !== 'undefined' && navigator.mediaDevices?.getUserMedia != null
    );
  }, []);

  const cancel = useCallback(() => {
    const run = runRef.current;
    if (!run) return;
    run.cancelled = true;
    runRef.current = null;
    release(run);
    if (run.recorder?.state === 'recording') run.recorder.stop();
    setPhase('idle');
  }, []);

  // A new chat, or the composer going away, drops what is under way.
  useEffect(() => {
    return () => {
      cancel();
      setNotice(null);
    };
  }, [sessionKey, cancel]);

  const finish = useCallback(() => {
    const recorder = runRef.current?.recorder;
    if (recorder?.state === 'recording') recorder.stop();
  }, []);

  const record = useCallback(async (run: Run) => {
    /** Ends the run, unless it was cancelled and so is no longer on screen. */
    const settle = (message: string | null) => {
      release(run);
      if (run.cancelled) return;
      runRef.current = null;
      setPhase('idle');
      setNotice(message);
    };

    try {
      run.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      // Cancelled while the browser was asking: the microphone is on by now.
      if (run.cancelled) {
        release(run);
        return;
      }
      const recorder = new MediaRecorder(run.stream);
      const chunks: Blob[] = [];
      const startedAt = Date.now();
      run.recorder = recorder;
      recorder.ondataavailable = (event) => chunks.push(event.data);
      // Also fires when the microphone is unplugged: what was said is kept.
      recorder.onstop = async () => {
        release(run);
        if (run.cancelled) return;
        if (Date.now() - startedAt < MIN_RECORDING_MS) {
          settle(TOO_SHORT);
          return;
        }
        setPhase('transcribing');
        try {
          const text = await transcribe(run, new Blob(chunks, { type: recorder.mimeType }));
          if (text == null || run.cancelled) return;
          if (text) onTextRef.current(text);
          settle(text ? null : NO_SPEECH);
        } catch (error) {
          settle(transcriptionNotice(error));
        }
      };
      recorder.start();
      setPhase('recording');
      run.timer = setInterval(() => {
        const elapsed = Math.floor((Date.now() - startedAt) / 1000);
        setSeconds(elapsed);
        if (elapsed >= MAX_RECORDING_SECONDS && recorder.state === 'recording') recorder.stop();
      }, 250);
    } catch (error) {
      settle(microphoneNotice(error));
    }
  }, []);

  const start = useCallback(() => {
    if (runRef.current) return;
    const run: Run = { cancelled: false };
    runRef.current = run;
    setSeconds(0);
    setNotice(null);
    setPhase('starting');
    void record(run);
  }, [record]);

  return { supported, phase, seconds, notice, start, finish, cancel };
}
