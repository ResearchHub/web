'use client';

import { ArrowRight, Check, RotateCcw, X } from 'lucide-react';
import { CSSProperties, useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Logo } from '@/components/ui/Logo';
import { cn } from '@/utils/styles';
import { createStoryPlayer, StoryPlayer } from './storyPlayer';
import { buildWelcomeBeats } from './welcomeBeats';
import { WelcomeScreen } from './WelcomeScreen';
import { STORY_STEPS } from './welcomeData';
import styles from './welcome.module.css';

interface WelcomeStoryProps {
  /** True when the viewer asked for reduced motion: each step shows finished and waits. */
  reducedMotion: boolean;
  onClose: () => void;
}

interface PlayState {
  step: number;
  playing: boolean;
  ended: boolean;
  /** Counts every time a step starts, so its progress bar restarts even on the same step. */
  turn: number;
  /** Each step's length in ms, for its progress bar. */
  durations: number[];
}

/**
 * How ResearchHub works, told through one real request for proposals. The replay screen
 * plays Ask, Propose and Fund by itself beside the three steps, which show where it is and
 * jump to a step when pressed; Replay starts again once it has finished. Side by side from
 * `md` up; on a phone the screen sits on top, with the steps in one row under it and the
 * current step's words below them.
 */
export function WelcomeStory({ reducedMotion, onClose }: WelcomeStoryProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const player = useRef<StoryPlayer | null>(null);
  const [state, setState] = useState<PlayState>({
    step: 0,
    playing: false,
    ended: false,
    turn: 0,
    durations: [],
  });

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const { beats, reset } = buildWelcomeBeats(root);
    const durations = beats.map((b) => b.dur);
    const story = createStoryPlayer({
      root,
      beats,
      still: reducedMotion,
      snapClass: styles.snap,
      reset,
      onBeat: (step, playing) =>
        setState((s) => ({ step, playing, ended: false, turn: s.turn + 1, durations })),
      onEnd: () => setState((s) => ({ ...s, ended: true })),
    });
    player.current = story;
    // Start once the card has laid out, so the cursor's first position is measured right.
    const frame = requestAnimationFrame(() => story.go(0));
    return () => {
      cancelAnimationFrame(frame);
      story.stop();
      player.current = null;
    };
  }, [reducedMotion]);

  const { step, playing, ended, turn, durations } = state;
  const current = STORY_STEPS[step];

  /** A step's progress: full once played, filling while it plays, empty before. */
  const progress = (i: number) => {
    if (i < step || (i === step && !playing)) return <i />;
    if (i !== step) return null;
    return (
      <i
        key={turn}
        className={styles.filling}
        style={{ animationDuration: `${durations[i]}ms` } as CSSProperties}
      />
    );
  };

  return (
    <div ref={rootRef} className={styles.story}>
      <div className={styles.side}>
        <div className={styles.top}>
          <Logo size={22} loading="eager" />
        </div>
        <Button
          variant="ghost"
          size="icon"
          onClick={onClose}
          className={cn(styles.close, 'h-9 w-9 rounded-full text-gray-500 hover:text-gray-700')}
          aria-label="Close"
        >
          <X className="h-[18px] w-[18px]" />
        </Button>

        <p className={styles.eyebrow}>The ResearchHub process</p>

        <ol className={styles.steps}>
          {STORY_STEPS.map((s, i) => {
            const status = i < step ? 'done' : i === step ? 'on' : 'next';
            return (
              <li key={s.name} data-s={status}>
                <button
                  type="button"
                  onClick={() => player.current?.go(i)}
                  aria-current={i === step ? 'step' : undefined}
                  aria-label={`Step ${i + 1}, ${s.name}: ${s.line}`}
                >
                  <span className={styles.num}>
                    {status === 'done' ? (
                      <Check className="h-4 w-4" strokeWidth={2.6} aria-hidden="true" />
                    ) : (
                      i + 1
                    )}
                  </span>
                  <span className={styles.stepText}>
                    <span className={styles.stepName}>{s.name}</span>
                    <span className={styles.stepLine}>{s.line}</span>
                    <span className={styles.subFold}>
                      <span>
                        <span className={styles.stepSub}>{s.sub}</span>
                      </span>
                    </span>
                  </span>
                </button>
                {/* The rail to the next step fills while this step plays. */}
                {i < STORY_STEPS.length - 1 && (
                  <span className={styles.rail} aria-hidden="true">
                    {progress(i)}
                  </span>
                )}
                {/* On a phone the steps sit in a row, each over a bar that fills as it plays. */}
                <span className={styles.bar} aria-hidden="true">
                  {progress(i)}
                </span>
              </li>
            );
          })}
        </ol>
        {/* On a phone the current step's words sit under the row of steps. */}
        <div key={step} className={styles.caption} aria-hidden="true">
          <b>{current.line}</b>
          <span>{current.sub}</span>
        </div>
        <div className={styles.grow} />

        <div className={styles.foot}>
          <Button
            size="lg"
            onClick={onClose}
            className="flex-1 gap-2 whitespace-nowrap rounded-full px-6"
          >
            Start exploring
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
          {ended && !reducedMotion && (
            <Button
              variant="ghost"
              onClick={() => player.current?.go(0)}
              className="gap-1.5 whitespace-nowrap rounded-full px-3 text-gray-600"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Replay
            </Button>
          )}
        </div>
      </div>

      <WelcomeScreen />
    </div>
  );
}
