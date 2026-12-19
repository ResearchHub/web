'use client';

import { useEffect, useState } from 'react';
import { cn } from '@/utils/styles';
import { useWorkTab } from './WorkHeader/WorkTabContext';

/** Narrowest the list may be; a thinner page margin shows no list. */
const MIN_WIDTH = 120;
const MAX_WIDTH = 220;
/** Space between the list and the window's edge, and between it and the text. */
const EDGE = 16;
const GAP = 24;
/** The list shows once the text's top has scrolled this near the top of the window. */
const SHOW_AT = 160;

interface Heading {
  id: string;
  title: string;
}

interface Layout {
  left: number;
  width: number;
  /** Past the header and still inside the text. */
  shown: boolean;
  current: number;
}

const HIDDEN: Layout = { left: 0, width: 0, shown: false, current: 0 };

/** The section headings of the proposal's text, which `DocumentSections` marks. */
function findHeadings(): HTMLElement[] {
  return Array.from(document.querySelectorAll<HTMLElement>('main h2[data-section-heading]'));
}

/**
 * The proposal's contents, in the page margin left of the text: hidden
 * while the header is on screen, then fixed beside the text as it scrolls,
 * marking the section being read (the last whose heading has passed the top
 * third of the window). It shows only where the margin is wide enough.
 */
export function ProposalOutline() {
  const { activeTab } = useWorkTab();
  const enabled = activeTab === 'paper';
  const [headings, setHeadings] = useState<Heading[]>([]);
  const [layout, setLayout] = useState<Layout>(HIDDEN);

  useEffect(() => {
    if (!enabled) {
      setHeadings([]);
      setLayout(HIDDEN);
      return;
    }

    let frame = 0;
    let found: HTMLElement[] = [];
    const update = () => {
      frame = 0;
      // The text renders after the page's first paint, so look again until
      // its headings are there.
      if (found.length === 0 || !found[0].isConnected) {
        found = findHeadings();
        const next = found.map((el) => ({ id: el.id, title: el.textContent?.trim() ?? '' }));
        setHeadings((prev) =>
          prev.length === next.length && prev.every((h, i) => h.id === next[i].id) ? prev : next
        );
      }
      const main = document.querySelector('main');
      const text = found[0]?.closest('section')?.parentElement;
      if (found.length < 2 || !main || !text) {
        setLayout(HIDDEN);
        return;
      }
      // The page scrolls inside a container that may not start at the
      // window's left edge (a left menu), so measure from it.
      const scroller = main.closest<HTMLElement>('.overflow-y-auto');
      const pageLeft = scroller?.getBoundingClientRect().left ?? 0;
      const mainLeft = main.getBoundingClientRect().left;
      const width = Math.min(MAX_WIDTH, mainLeft - pageLeft - EDGE - GAP);
      const box = text.getBoundingClientRect();
      const shown =
        width >= MIN_WIDTH && box.top <= SHOW_AT && box.bottom >= window.innerHeight / 2;
      const line = window.innerHeight / 3;
      let current = 0;
      found.forEach((el, index) => {
        if (el.getBoundingClientRect().top <= line) current = index;
      });
      const left = mainLeft - GAP - width;
      setLayout((prev) =>
        prev.left === left &&
        prev.width === width &&
        prev.shown === shown &&
        prev.current === current
          ? prev
          : { left, width, shown, current }
      );
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    // The page scrolls inside a container: hear it in the capture phase.
    document.addEventListener('scroll', schedule, { capture: true, passive: true });
    window.addEventListener('resize', schedule);
    // Catches the text rendering in, and sections opening, without a scroll.
    const observer = new MutationObserver(schedule);
    const main = document.querySelector('main');
    if (main) observer.observe(main, { childList: true, subtree: true });
    return () => {
      document.removeEventListener('scroll', schedule, { capture: true });
      window.removeEventListener('resize', schedule);
      observer.disconnect();
      if (frame) cancelAnimationFrame(frame);
    };
  }, [enabled]);

  if (!enabled || headings.length < 2 || layout.width < MIN_WIDTH) return null;

  return (
    <nav
      aria-label="Contents"
      aria-hidden={!layout.shown}
      style={{ left: layout.left, width: layout.width }}
      className={cn(
        'fixed top-[calc(var(--top-bar-height)+2rem)] z-10 hidden max-h-[calc(100vh-var(--top-bar-height)-4rem)] overflow-y-auto transition-[opacity,transform] duration-200 lg:block',
        layout.shown ? 'opacity-100' : 'pointer-events-none -translate-y-1 opacity-0'
      )}
    >
      <ol className="flex flex-col gap-0.5 border-l border-gray-200">
        {headings.map((heading, index) => {
          const isCurrent = layout.current === index;
          return (
            <li key={heading.id}>
              <button
                type="button"
                tabIndex={layout.shown ? 0 : -1}
                aria-current={isCurrent ? 'location' : undefined}
                onClick={() =>
                  document
                    .getElementById(heading.id)
                    ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                }
                className={cn(
                  '-ml-px block w-full border-l-2 py-1 pl-3 pr-1 text-left text-[13px] leading-[18px] transition-colors',
                  isCurrent
                    ? 'border-primary-600 font-semibold text-primary-700'
                    : 'border-transparent text-gray-500 hover:text-gray-900'
                )}
              >
                {heading.title}
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
