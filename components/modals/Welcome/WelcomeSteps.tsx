'use client';

import { CSSProperties, useEffect, useRef, useState } from 'react';
import { cn } from '@/utils/styles';
import { WelcomePlate } from './WelcomePlates';
import { createPlateMotion } from './welcomeMotion';
import styles from './welcome.module.css';

const STEPS = [
  { name: 'Ask', line: 'Post a question science should answer.' },
  { name: 'Propose', line: 'Scientists send plans to answer it.' },
  { name: 'Review', line: 'AI and expert reviewers check every plan.' },
  { name: 'Fund', line: 'Fund the best and follow the results.' },
];

/** How long each step's picture plays before the next one takes its place. */
const PLAY_MS = [3600, 4500, 3800, 5600];
/** The pause while one picture fades into the next, before the new one starts to move. */
const FADE_MS = 350;

interface WelcomeStepsProps {
  /** True when the viewer asked for reduced motion: pictures show finished and do not cycle. */
  reducedMotion: boolean;
}

/**
 * The four steps of the welcome card, one at a time: a single picture with the step's
 * words beside it, cycling Ask, Propose, Review, Fund and round again. The row of steps
 * underneath shows where the cycle is and jumps to a step when pressed.
 */
export function WelcomeSteps({ reducedMotion }: WelcomeStepsProps) {
  const picRefs = useRef<(HTMLDivElement | null)[]>([]);
  const jumpTo = useRef<(step: number) => void>(() => {});
  const [step, setStep] = useState(0);
  /** Counts every time a step starts, so the progress bar restarts even on the same step. */
  const [turn, setTurn] = useState(0);

  useEffect(() => {
    const svgs = picRefs.current.map(
      (pic) => pic?.querySelector<SVGSVGElement>('svg[data-plate]') ?? null
    );
    if (svgs.some((svg) => !svg)) return;
    const motions = svgs.map((svg, i) => createPlateMotion(svg as SVGSVGElement, i));

    if (reducedMotion) {
      svgs.forEach((svg, i) => {
        svg?.classList.add(styles.act);
        motions[i].still();
      });
      jumpTo.current = setStep;
      return () => {
        svgs.forEach((svg) => svg?.classList.remove(styles.act));
        motions.forEach((motion) => motion.stop());
      };
    }

    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    /** Ends the current wait early (a step was pressed). */
    let wake: (() => void) | null = null;
    let jump: number | null = null;
    const wait = (ms: number) =>
      new Promise<void>((resolve, reject) => {
        const done = () => {
          clearTimeout(timer);
          wake = null;
          if (cancelled) reject(new Error('cancelled'));
          else resolve();
        };
        wake = done;
        timer = setTimeout(done, ms);
      });
    jumpTo.current = (target) => {
      jump = target;
      wake?.();
    };

    const rewind = (i: number) => {
      svgs[i]?.classList.remove(styles.act);
      motions[i].reset();
    };
    const play = (i: number) => {
      const svg = svgs[i];
      if (!svg) return;
      // Restart the CSS animations: drop the class, force a style pass, add it back.
      svg.classList.remove(styles.act);
      svg.getBoundingClientRect();
      svg.classList.add(styles.act);
      motions[i].play();
    };

    const run = async () => {
      for (let i = 0; ; ) {
        rewind(i);
        setStep(i);
        setTurn((n) => n + 1);
        await wait(FADE_MS);
        if (jump === null) {
          play(i);
          await wait(PLAY_MS[i]);
        }
        i = jump ?? (i + 1) % STEPS.length;
        jump = null;
      }
    };
    run().catch(() => {});

    return () => {
      cancelled = true;
      clearTimeout(timer);
      wake = null;
      svgs.forEach((svg) => svg?.classList.remove(styles.act));
      motions.forEach((motion) => motion.stop());
    };
  }, [reducedMotion]);

  const current = STEPS[step];

  return (
    <div className={cn(styles.steps, reducedMotion && styles.still, 'flex flex-1 flex-col')}>
      <div className="flex flex-1 flex-col justify-center gap-5 sm:flex-row sm:items-center sm:gap-8">
        {/* The picture's size follows the screen's height, so the card fits without scrolling. */}
        <div
          className={cn(
            styles.stage,
            'mx-auto w-[min(100%,40dvh)] flex-none sm:mx-0 sm:w-[clamp(200px,38dvh,300px)]'
          )}
          aria-hidden="true"
        >
          {STEPS.map((s, i) => (
            <div
              key={s.name}
              ref={(el) => {
                picRefs.current[i] = el;
              }}
              className={styles.pic}
              data-on={i === step ? '1' : '0'}
            >
              <WelcomePlate step={i} />
            </div>
          ))}
        </div>
        {/* Tall enough for two lines of text, so the card does not jump between steps. */}
        <div className="min-h-[5.4em] min-w-0 flex-none sm:min-h-0 sm:flex-1">
          <div key={step} className={styles.words}>
            <h3 className="flex items-baseline gap-2.5 text-[26px] font-semibold leading-none tracking-[-0.02em] text-navy">
              <span className="font-bold text-primary-500">{step + 1}</span>
              {current.name}
            </h3>
            <p className="mt-3 text-[17px] leading-[1.45] text-gray-600">{current.line}</p>
          </div>
        </div>
      </div>

      <ol className="mt-[clamp(16px,3dvh,28px)] grid flex-none grid-cols-4 gap-2">
        {STEPS.map((s, i) => (
          <li key={s.name}>
            <button
              type="button"
              onClick={() => jumpTo.current(i)}
              aria-current={i === step ? 'step' : undefined}
              aria-label={`Step ${i + 1}, ${s.name}: ${s.line}`}
              className="group block w-full rounded-md pb-1 pt-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2"
            >
              <span
                className={cn(
                  'flex items-baseline gap-1.5 text-[13.5px] font-medium leading-none transition-colors duration-300',
                  i === step ? 'text-primary-500' : 'text-gray-500 group-hover:text-navy'
                )}
              >
                <span className="font-semibold">{i + 1}</span>
                {s.name}
              </span>
              <span className="mt-2 block h-[3px] overflow-hidden rounded-full bg-gray-200">
                {i < step && <span className="block h-full bg-primary-500" />}
                {i === step && (
                  <span
                    key={turn}
                    className={cn('block h-full bg-primary-500', !reducedMotion && styles.progress)}
                    style={{ animationDuration: `${FADE_MS + PLAY_MS[i]}ms` } as CSSProperties}
                  />
                )}
              </span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}
