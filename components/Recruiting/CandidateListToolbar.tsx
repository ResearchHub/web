'use client';

import type { ReactNode, RefObject } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Loader2,
  Lock,
  MailSearch,
  Trash2,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/form/Checkbox';
import { Skeleton } from '@/components/ui/Skeleton';
import { SortMenu } from '@/components/ui/SortMenu';
import { cn } from '@/utils/styles';
import { SORT_OPTIONS, type CandidateSort } from './listOrder';
import { peopleLabel } from './personFormat';

/** At most this many lookups may run at once for an account. */
export const EMAIL_LOOKUP_MAX = 10;

export interface SelectionControls {
  readonly count: number;
  /** Selected people whose email has not been looked up. */
  readonly emailable: number;
  readonly emailLocked: boolean;
  readonly onFindEmails: () => void;
  readonly onRemove: () => void;
  readonly onClear: () => void;
}

export interface PageControls {
  /** 1-based positions of the first and last person on the page. */
  readonly first: number;
  readonly last: number;
  readonly onPrevious: (() => void) | null;
  readonly onNext: (() => void) | null;
}

interface CandidateListToolbarProps {
  readonly headingRef: RefObject<HTMLHeadingElement | null>;
  /** Null while the list loads and the chat has not said how many it holds. */
  readonly count: number | null;
  readonly updating: boolean;
  /** Everyone on the page, some of them, or nobody is selected; null with nobody to select. */
  readonly pageChecked: boolean | 'some' | null;
  readonly onCheckPage: (checked: boolean) => void;
  readonly selection: SelectionControls;
  readonly sort: CandidateSort;
  readonly onSort: (sort: CandidateSort) => void;
  /** Null when everyone fits on one page. */
  readonly pages: PageControls | null;
  readonly exporting: boolean;
  /** Null when there is nothing to export. */
  readonly onExport: (() => void) | null;
}

/**
 * The bar over the cards: select the page, how many people, the order, the
 * page and Export CSV. While people are selected it says what can be done
 * with them instead (on a phone a bar under the cards does, see
 * `SelectionBar`).
 */
export function CandidateListToolbar({
  headingRef,
  count,
  updating,
  pageChecked,
  onCheckPage,
  selection,
  sort,
  onSort,
  pages,
  exporting,
  onExport,
}: CandidateListToolbarProps) {
  const selecting = selection.count > 0;
  return (
    <div className="flex min-h-[57px] shrink-0 flex-wrap items-center gap-x-3 gap-y-1 border-b border-gray-200 bg-white px-4 py-2 tablet:px-5">
      {pageChecked != null && (
        <label className="-m-2 flex cursor-pointer p-2">
          <Checkbox
            ref={(box) => {
              if (box) box.indeterminate = pageChecked === 'some';
            }}
            checked={pageChecked === true}
            onCheckedChange={onCheckPage}
            aria-label="Select everyone on this page"
            className={cn(
              pageChecked === 'some' && '[&_input]:border-primary-600 [&_input]:bg-primary-200'
            )}
          />
        </label>
      )}
      {/* The heading stays in the page while the selection takes its place, to hold focus. */}
      <div className={cn('flex items-center gap-1.5', selecting && 'tablet:sr-only')}>
        <h1
          ref={headingRef}
          tabIndex={-1}
          className="text-sm font-semibold text-gray-900 focus:outline-none"
          aria-live="polite"
        >
          {count == null ? <span className="sr-only">Loading the list</span> : peopleLabel(count)}
        </h1>
        {count == null && <Skeleton className="h-4 w-20" />}
        {updating && (
          <output className="flex items-center gap-1 text-xs text-primary-700">
            <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
            <span>Updating list…</span>
          </output>
        )}
      </div>

      {selecting ? (
        <div className="hidden min-w-0 flex-1 items-center gap-2 tablet:flex">
          <SelectionActions selection={selection} />
        </div>
      ) : null}

      <div className={cn('ml-auto flex items-center gap-2', selecting && 'tablet:hidden')}>
        {pageChecked != null && (
          <div className="flex items-center gap-1">
            <span className="hidden text-xs text-gray-500 lg:inline" aria-hidden="true">
              Sort by:
            </span>
            <SortMenu options={SORT_OPTIONS} value={sort} onChange={onSort} triggerVariant="chip" />
          </div>
        )}
        <Button
          variant="outlined"
          size="sm"
          onClick={onExport ?? undefined}
          disabled={exporting || onExport == null}
          aria-label="Export CSV"
          className="shrink-0 gap-1.5 px-2 lg:px-3"
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          <span className="hidden lg:inline">{exporting ? 'Exporting…' : 'Export CSV'}</span>
        </Button>
      </div>
      {pages && <Pages pages={pages} />}
    </div>
  );
}

function Pages({ pages }: { readonly pages: PageControls }) {
  return (
    <nav aria-label="Pages of the list" className="ml-auto flex items-center tablet:ml-0">
      <span
        className="mr-1 whitespace-nowrap text-xs tabular-nums text-gray-600"
        aria-live="polite"
      >
        {pages.first} – {pages.last}
      </span>
      <PageButton label="Previous page" onClick={pages.onPrevious}>
        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
      </PageButton>
      <PageButton label="Next page" onClick={pages.onNext}>
        <ChevronRight className="h-4 w-4" aria-hidden="true" />
      </PageButton>
    </nav>
  );
}

/** Not `disabled` at the ends, which would drop the keyboard's focus. */
export function PageButton({
  label,
  onClick,
  children,
}: {
  readonly label: string;
  readonly onClick: (() => void) | null;
  readonly children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-disabled={onClick == null}
      onClick={onClick ?? undefined}
      className={cn(
        'flex h-8 w-8 items-center justify-center rounded-lg text-gray-600 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500',
        onClick == null ? 'cursor-default opacity-40' : 'hover:bg-gray-100 hover:text-gray-900'
      )}
    >
      {children}
    </button>
  );
}

/** The selection's bar under the cards on a phone. */
export function SelectionBar({ selection }: { readonly selection: SelectionControls }) {
  if (selection.count === 0) return null;
  return (
    <div className="flex shrink-0 items-center gap-2 border-t border-gray-200 bg-white px-4 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] tablet:hidden">
      <SelectionActions selection={selection} />
    </div>
  );
}

/** Why Find emails cannot run on this selection; null when it can. */
function findEmailsBlock({ emailable, emailLocked }: SelectionControls): string | null {
  if (emailLocked) return null;
  if (emailable === 0) return 'Emails for everyone selected have been looked up';
  if (emailable > EMAIL_LOOKUP_MAX) return `Select up to ${EMAIL_LOOKUP_MAX} people at a time`;
  return null;
}

function SelectionActions({ selection }: { readonly selection: SelectionControls }) {
  const block = findEmailsBlock(selection);
  const EmailIcon = selection.emailLocked ? Lock : MailSearch;
  return (
    <>
      <p className="whitespace-nowrap text-sm font-semibold text-gray-900">
        {selection.count} selected
      </p>
      <Button
        variant="outlined"
        size="sm"
        onClick={selection.onFindEmails}
        disabled={block != null}
        title={
          block ??
          (selection.emailLocked ? 'Email and LinkedIn lookup comes with the pass' : undefined)
        }
        className="shrink-0 gap-1.5 px-2 disabled:pointer-events-auto disabled:cursor-not-allowed tablet:px-3"
      >
        <EmailIcon className="h-4 w-4" aria-hidden="true" />
        Find emails
      </Button>
      <Button
        variant="outlined"
        size="sm"
        onClick={selection.onRemove}
        className="shrink-0 gap-1.5 px-2 text-red-600 hover:bg-red-50 hover:text-red-700 tablet:px-3"
      >
        <Trash2 className="h-4 w-4" aria-hidden="true" />
        Remove
      </Button>
      {block && <p className="hidden min-w-0 truncate text-xs text-gray-500 lg:block">{block}</p>}
      <Button
        variant="ghost"
        size="sm"
        onClick={selection.onClear}
        className="ml-auto shrink-0 px-2"
      >
        Clear
      </Button>
    </>
  );
}
