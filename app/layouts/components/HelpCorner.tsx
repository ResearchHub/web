'use client';

import { BaseMenu } from '@/components/ui/form/BaseMenu';
import { cn } from '@/utils/styles';
import { HelpMenuItems } from './HelpMenuItems';

/** A question mark on its own, drawn as lucide draws the one in its CircleHelp. */
function QuestionMark({ className }: { readonly className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
      <path d="M12 17h.01" />
    </svg>
  );
}

const CARD = 'w-[296px] rounded-xl p-1.5 shadow-lg';

/**
 * 16px up from the bottom, past the home indicator or X's docked post
 * (`--covered-bottom`, see XInAppBrowser) and whatever the page lays over the
 * screen's bottom.
 */
const CORNER_BOTTOM =
  'calc(1rem + max(env(safe-area-inset-bottom, 0px), var(--covered-bottom, 0px)) + var(--join-banner-height, 0px) + var(--help-lift, 0px))';

/**
 * Help and Contact us, from a round ? fixed at the bottom left of every page
 * (see PageLayout), where the ☰ menu's help used to be. Its card opens
 * upward. It rises over what covers the bottom of the screen: a phone's
 * action bar (StickyActionBar, marked `data-sticky-action-bar`) or the
 * visitor's Join banner (`--join-banner-height`). On a phone it slides away
 * with the top bar as the page scrolls down, and comes back with it.
 */
export function HelpCorner() {
  return (
    <div
      style={{ bottom: CORNER_BOTTOM }}
      className={cn(
        'fixed left-4 z-40 tablet:!left-6',
        // The action bar is for screens under 1024px; the sidebar has the actions from there up.
        'group-has-[[data-sticky-action-bar]]/shell:[--help-lift:72px] lg:![--help-lift:0px]',
        'transition-[opacity,transform] duration-300 ease-in-out',
        'group-data-[top-bar-hidden]/shell:pointer-events-none group-data-[top-bar-hidden]/shell:translate-y-4 group-data-[top-bar-hidden]/shell:opacity-0'
      )}
    >
      <BaseMenu
        side="top"
        align="start"
        sideOffset={8}
        className={CARD}
        trigger={
          <button
            type="button"
            aria-label="Help and contact us"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-gray-200 bg-white text-navy shadow-[0_4px_14px_rgba(11,21,48,0.10)] outline-none transition-colors hover:border-gray-300 focus-visible:ring-2 focus-visible:ring-primary-500 data-[state=open]:border-navy data-[state=open]:bg-navy data-[state=open]:text-white"
          >
            <QuestionMark className="h-5 w-5" />
          </button>
        }
      >
        <HelpMenuItems />
      </BaseMenu>
    </div>
  );
}

/**
 * The same help card from a ? in the top bar, for the workspace, which fills
 * the screen with its own panes and has no corner to spare.
 */
export function HelpBarButton() {
  return (
    <BaseMenu
      align="end"
      sideOffset={6}
      className={CARD}
      trigger={
        <button
          type="button"
          aria-label="Help and contact us"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-gray-700 transition-colors hover:bg-gray-100 data-[state=open]:bg-gray-100"
        >
          <QuestionMark className="h-5 w-5" />
        </button>
      }
    >
      <HelpMenuItems />
    </BaseMenu>
  );
}
