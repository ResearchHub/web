'use client';

import { ArrowRight, RotateCcw, X } from 'lucide-react';
import { CSSProperties, useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Logo } from '@/components/ui/Logo';
import { cn } from '@/utils/styles';
import { createStoryPlayer, StoryPlayer } from './storyPlayer';
import { buildWelcomeBeats } from './welcomeBeats';
import { WelcomeScreen } from './WelcomeScreen';
import { STORY_FACTS, STORY_STEPS } from './welcomeData';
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
 * How ResearchHub works, told through one real request for proposals: the replay screen
 * plays Ask, Propose and Fund by itself, with the step's words beside it. The step row jumps
 * to a step, and Replay starts again once it has finished. Side by side from `md` up; on a
 * phone the screen sits on top and the words, steps and button stack under it.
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
  const words = STORY_STEPS[step];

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

        <p className={styles.eyebrow}>One real question, start to finish</p>
        <div key={step} className={cn(styles.words, styles.wIn)}>
          <p className={styles.stepName}>
            <span>{step + 1}</span>
            {words.name}
          </p>
          <p className={styles.stepLine}>{words.line}</p>
          <p className={styles.stepSub}>{words.sub}</p>
        </div>
        <div className={styles.grow} />

        <ol className={styles.facts} aria-label="What really happened">
          {STORY_FACTS.map((f, i) => (
            <li key={f.label} data-s={i < step ? 'done' : i === step ? 'on' : 'next'}>
              <b>{f.label}</b>
              <span>{f.text}</span>
            </li>
          ))}
        </ol>

        <ol className={styles.prog}>
          {STORY_STEPS.map((s, i) => (
            <li key={s.name}>
              <button
                type="button"
                onClick={() => player.current?.go(i)}
                aria-current={i === step ? 'step' : undefined}
                aria-label={`Step ${i + 1}, ${s.name}: ${s.line}`}
              >
                <span className={cn(styles.pl, i === step && styles.plOn)}>
                  <b>{i + 1}</b>
                  {s.name}
                </span>
                <span className={styles.pb}>
                  {(i < step || (i === step && !playing)) && <i className={styles.full} />}
                  {i === step && playing && (
                    <i
                      key={turn}
                      className={styles.filling}
                      style={{ animationDuration: `${durations[i]}ms` } as CSSProperties}
                    />
                  )}
                </span>
              </button>
            </li>
          ))}
        </ol>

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
