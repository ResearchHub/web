'use client';

import { useEffect, useRef } from 'react';
import { Check, Loader2, Mic, X } from 'lucide-react';
import type { VoiceInput } from '@/hooks/useVoiceInput';
import { MAX_RECORDING_SECONDS } from '@/types/transcription';
import { cn } from '@/utils/styles';

interface VoiceInputControlsProps {
  readonly voice: VoiceInput;
  /** Recording cannot start; one under way is not affected. */
  readonly disabled: boolean;
}

/** The timer turns red with this long left. */
const ENDING_SOON_SECONDS = 15;

const BUTTON_CLASS =
  'flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent';

const formatTime = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

/** The composer's microphone; while recording, the timer with discard and done. */
export function VoiceInputControls({ voice, disabled }: VoiceInputControlsProps) {
  const { phase, seconds } = voice;
  const recording = phase === 'recording';

  // The microphone the done button replaces had focus.
  const doneRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (recording) doneRef.current?.focus();
  }, [recording]);

  if (!voice.supported) return null;

  if (phase === 'idle' || phase === 'starting') {
    return (
      <button
        type="button"
        onClick={voice.start}
        disabled={disabled || phase === 'starting'}
        title="Speak your message"
        className={BUTTON_CLASS}
      >
        <Mic className="h-4 w-4" aria-hidden="true" />
        <span className="sr-only">Speak your message</span>
      </button>
    );
  }

  return (
    <div className="flex shrink-0 items-center gap-1">
      <output className="sr-only">
        {recording ? 'Recording. Press Escape to discard.' : 'Turning speech into text'}
      </output>
      {recording ? (
        // Hidden from screen readers, which would read out every second.
        <span
          aria-hidden="true"
          className={cn(
            'flex items-center gap-1.5 text-xs tabular-nums',
            MAX_RECORDING_SECONDS - seconds <= ENDING_SOON_SECONDS
              ? 'text-red-600'
              : 'text-gray-600'
          )}
        >
          <span className="h-2 w-2 rounded-full bg-red-500 motion-safe:animate-pulse" />
          {formatTime(seconds)}
        </span>
      ) : (
        <span aria-hidden="true" className="flex items-center gap-1.5 text-xs text-gray-600">
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
          {/* A phone's row has no room for the words beside the toolbar. */}
          <span className="hidden tablet:!inline">Transcribing…</span>
        </span>
      )}
      <button
        type="button"
        onClick={voice.cancel}
        title="Discard recording"
        className={BUTTON_CLASS}
      >
        <X className="h-4 w-4" aria-hidden="true" />
        <span className="sr-only">Discard recording</span>
      </button>
      {recording && (
        <button
          ref={doneRef}
          type="button"
          onClick={voice.finish}
          title="Done: add to message"
          className={cn(BUTTON_CLASS, 'bg-gray-100 text-gray-900 hover:bg-gray-200')}
        >
          <Check className="h-4 w-4" aria-hidden="true" />
          <span className="sr-only">Done: add to message</span>
        </button>
      )}
    </div>
  );
}
