'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Check, Pause, Play, Sparkles } from 'lucide-react';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { cn } from '@/utils/styles';
import { CellBackdrop } from './CellBackdrop';
import { DEMO_DONE, DEMO_STEP_MS, DEMO_STEPS, HeroDemo } from './HeroDemo';
import { TrialLink } from './LandingActions';
import { LIFE_SCIENCE_RESEARCHERS } from './landingData';
import { HEADING, PRIMARY_ACTION } from './landingStyle';

const POINTS: readonly string[] = [
  'Talk or type, and refine as you go',
  `${LIFE_SCIENCE_RESEARCHERS} life science researchers`,
  'You decide who to approach',
];

/** The hero: what the tool does in words, and beside them the tool doing it. */
export function LandingHero({ trialNote }: { readonly trialNote: string }) {
  const still = useMediaQuery('(prefers-reduced-motion: reduce)') ?? false;
  const [paused, setPaused] = useState(false);
  const [step, setStep] = useState(0);
  const demoRef = useRef<HTMLDivElement>(null);
  const [onScreen, setOnScreen] = useState(true);

  useEffect(() => {
    const demo = demoRef.current;
    if (!demo || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting));
    observer.observe(demo);
    return () => observer.disconnect();
  }, []);

  const playing = !still && !paused && onScreen;
  useEffect(() => {
    if (!playing) return;
    const clock = setInterval(() => setStep((t) => (t + 1) % DEMO_STEPS), DEMO_STEP_MS);
    return () => clearInterval(clock);
  }, [playing]);

  const PauseIcon = paused ? Play : Pause;

  return (
    <section className="relative isolate px-4 pt-12 tablet:px-6 tablet:pt-[72px]">
      <CellBackdrop still={still} paused={paused} />
      <div className="mx-auto flex w-full max-w-[1240px] flex-col gap-10 lg:flex-row lg:items-center">
        <div className="flex min-w-0 flex-col items-start gap-4 lg:flex-[1_1_0%]">
          <p className="inline-flex items-center gap-1.5 rounded-full bg-gray-100 px-3 py-[5px] text-xs font-semibold text-gray-900">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Talent search built for life sciences
          </p>
          <h1
            className={cn(
              HEADING,
              'text-balance text-[2.5rem] leading-[1.05] tracking-[-1.8px] tablet:text-5xl'
            )}
          >
            Find the scientists other recruiting tools miss.
          </h1>
          <p className="max-w-[560px] text-[17px] leading-[1.55] text-gray-600">
            Tell it who you need, out loud or in writing. It reads the research and brings back a
            ranked short list, with the papers behind every name.
          </p>
          <TrialLink
            className={cn(PRIMARY_ACTION, 'mt-1')}
            icon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
          />
          <p className="text-[13px] text-gray-600">{trialNote}</p>
          <ul className="mt-2 flex flex-col gap-2 text-sm text-gray-900">
            {POINTS.map((point) => (
              <li key={point} className="flex items-center gap-2.5">
                <Check className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
                {point}
              </li>
            ))}
          </ul>
        </div>

        <div ref={demoRef} className="relative min-w-0 lg:flex-[1.5_1_0%]">
          <HeroDemo step={still ? DEMO_DONE : step} />
          {!still && (
            <button
              type="button"
              onClick={() => setPaused((was) => !was)}
              className="absolute right-0 top-full mt-2 inline-flex h-8 items-center gap-1.5 rounded-lg px-2 text-xs font-medium text-gray-600 hover:bg-gray-100 hover:text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
            >
              <PauseIcon className="h-3.5 w-3.5" aria-hidden="true" />
              {paused ? 'Play animation' : 'Pause animation'}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
