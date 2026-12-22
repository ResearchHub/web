'use client';

import { usePathname } from 'next/navigation';
import { MessageSquareText } from 'lucide-react';
import { FeedbackPopover } from './FeedbackPopover';

/**
 * Pages without the button. The workspace and Scientist Finder have a chat
 * box in that corner (the workspace opens feedback from its top bar instead).
 * The rest are single steps of signing in or joining, some with a secret in
 * their address, which must not be sent along as the page.
 */
const HIDDEN_ON = [
  '/workspace',
  '/recruiting',
  '/auth',
  '/oauth',
  '/verify',
  '/reset',
  '/note/join',
];

/**
 * "Feedback" at the bottom left of every page. It sits above whatever is
 * pinned to the bottom of the screen (`.feedback-corner` in globals.css) and
 * under the top bar's menus and dialogs.
 */
export function FeedbackCorner() {
  const pathname = usePathname();
  if (HIDDEN_ON.some((path) => pathname === path || pathname.startsWith(`${path}/`))) return null;

  return (
    <div className="feedback-corner fixed left-4 z-[45] print:hidden">
      <FeedbackPopover
        side="top"
        align="start"
        trigger={
          <button
            type="button"
            className="flex h-10 items-center gap-2 rounded-full border border-gray-200 bg-white pl-3.5 pr-4 text-sm font-medium text-gray-900 shadow-lg outline-none transition-colors hover:bg-gray-50 focus-visible:ring-2 focus-visible:ring-primary-500 data-[state=open]:bg-gray-100"
          >
            <MessageSquareText className="h-4 w-4" aria-hidden="true" />
            Feedback
          </button>
        }
      />
    </div>
  );
}
