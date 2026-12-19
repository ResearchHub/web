'use client';

import { BaseMenu } from '@/components/ui/form/BaseMenu';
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
 * Help and Contact us (HelpMenuItems) from a ? in the top bar, for the
 * workspace, which fills the screen with its own panes and has no Explore
 * menu; every other page has them at the foot of Explore (SiteNav).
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
