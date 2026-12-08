'use client';

import { ArrowLeft } from 'lucide-react';
import { useSmartBack } from '@/hooks/useSmartBack';

/** A page opened from a feed, a list or a link: an RFP, a proposal, a paper and the like. */
export interface DetailPage {
  /** What kind of page it is, beside the back arrow. */
  readonly label: string;
  /** For phones, where the bar is short of room. */
  readonly compactLabel?: string;
  /** Where the arrow leads when the page was opened directly, with nothing to go back to. */
  readonly fallbackHref: string;
}

const DETAIL_PAGES: ReadonlyArray<readonly [prefix: string, page: DetailPage]> = [
  ['/rfp/', { label: 'RFP', fallbackHref: '/fund' }],
  ['/proposal/', { label: 'Proposal', fallbackHref: '/fund/proposals' }],
  ['/report/', { label: 'Registered report', compactLabel: 'Report', fallbackHref: '/' }],
  ['/paper/', { label: 'Paper', fallbackHref: '/' }],
  ['/post/', { label: 'Preprint', fallbackHref: '/' }],
  ['/question/', { label: 'Question', fallbackHref: '/' }],
  ['/author/', { label: 'Profile', fallbackHref: '/' }],
  ['/list/', { label: 'List', fallbackHref: '/lists' }],
];

/** The detail page at this address, or null if it is not one. */
export function detailPageAt(pathname: string): DetailPage | null {
  return DETAIL_PAGES.find(([prefix]) => pathname.startsWith(prefix))?.[1] ?? null;
}

/**
 * After a hairline beside the logo on a detail page: a back arrow and what
 * kind of page it is. On a phone the bar slides back in as soon as the page
 * scrolls up, so the arrow is never far, even installed to the home screen,
 * where there is no browser back button.
 */
export function TopNavBack({ page }: { readonly page: DetailPage }) {
  const goBack = useSmartBack(page.fallbackHref);

  return (
    <div className="flex min-w-0 items-center">
      <span aria-hidden className="mx-2 h-5 w-px shrink-0 bg-gray-200" />
      <button
        type="button"
        onClick={goBack}
        aria-label="Back"
        className="-ml-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-gray-700 transition-colors hover:bg-gray-100"
      >
        <ArrowLeft className="h-5 w-5" aria-hidden="true" />
      </button>
      <span className="ml-0.5 min-w-0 truncate text-[17px] font-semibold tracking-[-0.2px] text-gray-900">
        {page.compactLabel ? (
          <>
            <span className="tablet:!hidden">{page.compactLabel}</span>
            <span className="hidden tablet:!inline">{page.label}</span>
          </>
        ) : (
          page.label
        )}
      </span>
    </div>
  );
}
