'use client';

import { useEffect, useState } from 'react';
import { cn } from '@/utils/styles';
import { useOptionalRfpActivity } from './activity/RfpActivity';
import { useOptionalRfpTabs } from './RfpTabsContext';
import { HERO_CTA_ATTR } from './tabs';

/**
 * Whether the bar's buttons are wanted: once every shown button it repeats
 * (marked `selector`) has scrolled away above the top of the screen, or
 * under the pinned tabs. Buttons that start below the first screen (a short
 * phone, or large text) have not been passed yet, so the bar does not cover
 * the box they sit in. A tab hidden with its panel has no shown buttons, so
 * a tab without any shows the bar at once. It is measured on scroll and
 * resize, once a frame, and again when the tab changes.
 */
function usePassed(selector: string, tab: string | null, offset: number): boolean {
  const [passed, setPassed] = useState(false);

  useEffect(() => {
    let frame = 0;
    const measure = () => {
      frame = 0;
      const shown = [...document.querySelectorAll(selector)].filter(
        (el) => el.getClientRects().length > 0
      );
      setPassed(shown.every((el) => el.getBoundingClientRect().bottom < offset));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [selector, tab, offset]);

  return passed;
}

/**
 * The pinned bar's place and whether it shows. With the tabs, it has no
 * height of its own on wide screens, so the activity docked beside the call
 * runs to the bottom, and on the call it keeps clear of that column. Spread
 * `props` on the bar's outer element; its inner bars are the page's own.
 */
export function useActionDock(pageSelector?: string) {
  const tabs = useOptionalRfpTabs();
  const activity = useOptionalRfpActivity();
  const selector = [pageSelector, `[${HERO_CTA_ATTR}]`].filter(Boolean).join(', ');
  // Under the pinned tabs a button is as good as gone.
  const shown = usePassed(selector, tabs?.tab ?? null, tabs ? 65 : 0);
  const onCall = tabs?.tab === 'call';
  return {
    shown,
    props: {
      className: cn(
        'pointer-events-none sticky bottom-0 z-40 flex justify-center transition-[transform,opacity] duration-500 ease-out tablet:bottom-5 tablet:px-6',
        tabs && 'tablet:h-0 tablet:items-end',
        onCall && 'tablet:pr-[104px]',
        onCall && !activity?.railFolded && 'sidebar-compact:pr-[376px]',
        shown
          ? 'translate-y-0 opacity-100'
          : cn('translate-y-[130%] opacity-0', tabs && 'tablet:translate-y-28')
      ),
      'data-bottom-bar': 'dock',
      'aria-hidden': !shown,
      inert: !shown,
    },
  };
}
