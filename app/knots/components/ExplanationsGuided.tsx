'use client';

import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { cn } from '@/utils/styles';
import { EXPLANATIONS } from '../data/content';
import { Likeness } from './ExplanationLikenesses';
import { FilmDefs, MechanismFilm } from './ExplanationsFilms';
import { NOTE, PANEL, Source } from './ExplanationsPlain';

/**
 * The seven accounts for a general reader, one at a time: the idea in plain
 * words, a labelled picture of it in the body, an everyday likeness, and
 * what would happen when a knot lets go. It walks through the seven on its
 * own while on screen (each stays for one run of its pictures), until the
 * visitor picks one. All seven names and the first idea are server-rendered.
 */

/** Seconds each idea shows: one run of its pictures (knots.css, `k-film-*`). */
const DWELL = 7;

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

export function ExplanationsGuided() {
  const [active, setActive] = useState(0);
  const [auto, setAuto] = useState(true);
  const [onScreen, setOnScreen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    if (
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      new URLSearchParams(window.location.search).get('knots-motion') === 'reduce'
    ) {
      setAuto(false);
      return;
    }
    const io = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting), {
      threshold: 0.35,
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!auto || !onScreen) return;
    const id = window.setTimeout(
      () => setActive((i) => (i + 1) % EXPLANATIONS.length),
      DWELL * 1000
    );
    return () => window.clearTimeout(id);
  }, [auto, onScreen, active]);

  // On phones the tabs scroll sideways: keep the one that is on in view,
  // without moving the page.
  useEffect(() => {
    const row = strip.current;
    const tab = tabs.current[active];
    if (!row || !tab || row.scrollWidth <= row.clientWidth) return;
    const left = tab.offsetLeft - (row.clientWidth - tab.offsetWidth) / 2;
    row.scrollTo({ left, behavior: 'smooth' });
  }, [active]);

  const pick = (i: number) => {
    setAuto(false);
    setActive(i);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const next = (active + step + EXPLANATIONS.length) % EXPLANATIONS.length;
    pick(next);
    tabs.current[next]?.focus();
  };

  const current = EXPLANATIONS[active];

  return (
    <div
      ref={root}
      data-auto={auto && onScreen}
      className="k-reveal mt-12 tablet:mt-16"
      style={{ '--k-dwell': `${DWELL}s` } as React.CSSProperties}
    >
      <FilmDefs />
      <div
        ref={strip}
        role="tablist"
        aria-label="Seven ideas about what a knot is"
        onKeyDown={onKeyDown}
        className="relative -mx-5 flex gap-1.5 overflow-x-auto px-5 pb-2 [scrollbar-width:none] tablet:mx-0 tablet:grid tablet:grid-cols-7 tablet:gap-0 tablet:overflow-visible tablet:px-0 tablet:pb-0 [&::-webkit-scrollbar]:hidden"
      >
        {EXPLANATIONS.map((e, i) => {
          const selected = i === active;
          return (
            <button
              key={e.id}
              ref={(el) => {
                tabs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`knots-idea-tab-${e.id}`}
              aria-selected={selected}
              aria-controls="knots-idea"
              tabIndex={selected ? 0 : -1}
              onClick={() => pick(i)}
              className={cn(
                'group relative shrink-0 whitespace-nowrap rounded-full border px-4 py-2 text-left transition-colors tablet:whitespace-normal tablet:rounded-none tablet:border-0 tablet:border-t tablet:px-0 tablet:pb-5 tablet:pr-3 tablet:pt-4',
                selected
                  ? 'border-[color:var(--k-warm)] text-[var(--k-text)] tablet:border-[color:var(--k-line-2)]'
                  : 'border-[color:var(--k-line-2)] text-[var(--k-mute)] hover:text-[var(--k-text)]'
              )}
            >
              <span
                aria-hidden
                className="k-tab-fill absolute inset-x-0 -top-px hidden h-px [background:var(--k-ramp)] tablet:block"
              />
              <span className="k-mono mr-2 text-[10.5px] tablet:mr-0 tablet:block">
                {String(i + 1).padStart(2, '0')}
              </span>
              <span className="text-[14px] font-medium tablet:mt-1.5 tablet:block tablet:text-[14.5px] tablet:leading-tight">
                {e.plain.short}
              </span>
            </button>
          );
        })}
      </div>

      <div
        id="knots-idea"
        role="tabpanel"
        aria-labelledby={`knots-idea-tab-${current.id}`}
        className="mt-5 grid grid-cols-1 gap-5 tablet:mt-8 content-md:grid-cols-12 content-md:gap-8"
      >
        <div
          className={cn(
            PANEL,
            'flex flex-col px-3 py-5 tablet:px-8 tablet:py-7 content-md:col-span-7'
          )}
        >
          <p className="k-mono px-1 text-[10px] text-[var(--k-mute)]">In the body</p>
          <div className="my-auto pt-2">
            <MechanismFilm key={current.id} id={current.id} labelled />
          </div>
        </div>

        <div className="flex flex-col rounded-[14px] border border-[color:var(--k-line)] bg-[var(--k-night-2)] p-6 tablet:p-8 content-md:col-span-5">
          <p className="k-mono text-[var(--k-mute)]">
            Idea {active + 1} of {EXPLANATIONS.length}
          </p>
          <h3
            key={current.id}
            className="k-fade-in k-serif mt-3 text-[34px] leading-[1.02] tablet:text-[42px]"
          >
            {current.plain.name}
          </h3>
          <p className="mt-4 text-[16px] leading-[1.55] text-[var(--k-soft)]">
            {current.plain.says}
          </p>

          <div className="mt-6 flex items-center gap-4 rounded-[12px] border border-[color:var(--k-line)] p-3">
            <div className="w-[44%] shrink-0">
              <Likeness key={current.id} id={current.id} />
            </div>
            <p>
              <span className="k-mono block text-[10px] text-[var(--k-mute)]">It is like</span>
              <span className="k-serif mt-1 block text-[21px] leading-[1.08] tablet:text-[23px]">
                {capital(current.plain.like)}
              </span>
            </p>
          </div>

          <div className="mt-6 border-t border-[color:var(--k-line)] pt-4 content-md:mt-auto">
            <p className="k-mono text-[var(--k-mute)]">When it lets go</p>
            <p className="k-serif mt-1.5 text-[26px] leading-[1.08] tablet:text-[30px]">
              <em>{current.plain.after}</em>
            </p>
            <Source account={current} className="mt-4" />
          </div>
        </div>
      </div>

      <p className="mt-5 text-[12.5px] leading-[1.55] text-[var(--k-mute)]">{NOTE}</p>
    </div>
  );
}
