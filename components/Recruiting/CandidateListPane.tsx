'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Download, Loader2 } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { RemovePersonDialog } from '@/components/modals/Recruiting/RemovePersonDialog';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { useRecruitingExport, type UseRecruitingListResult } from '@/hooks/useRecruitingList';
import type { RecruitingPerson } from '@/types/recruiting';
import { cn } from '@/utils/styles';
import { CandidatePanel } from './CandidatePanel';
import { CandidateTable, CandidateTableSkeleton } from './CandidateTable';
import { MORE_PEOPLE_TEXT } from './pass/limitCopy';
import { PassOfferButton } from './pass/PassOffer';
import { useRecruitingPass } from './pass/RecruitingPassContext';
import { peopleLabel } from './personFormat';

interface CandidateListPaneProps {
  readonly chatId: number;
  readonly title: string | null;
  readonly list: UseRecruitingListResult;
  /** The chat's own count, shown while the list itself loads. */
  readonly expectedCount: number;
  /** A refill job is running, or an agent turn while the chat is out of sight. */
  readonly updating?: boolean;
  /** The agent is working on the search, so an empty list may be about to fill. */
  readonly working?: boolean;
  /** A job is refilling the list in the background, so an empty one may be about to fill. */
  readonly refilling?: boolean;
  /** The last refill failed or never ran, and may be tried again; null otherwise. */
  readonly refillRetry?: RefillRetry | null;
  /** `list` is the newest copy there is; false while a newer one is on its way. */
  readonly current?: boolean;
  /** Shown between the heading and the table: the filters in force, when the rail is hidden. */
  readonly filterBar?: ReactNode;
}

interface RefillRetry {
  /** Resolves true when there is nothing more to say about it. */
  readonly onRetry: () => Promise<boolean>;
  readonly retrying: boolean;
  /** Why the last try did not start a refill. */
  readonly note: string | null;
}

/**
 * What an empty list says; null for nothing. It is only final once no turn or
 * refill is running and no newer copy is on its way. A newer copy that failed
 * to load is the error bar's to explain.
 */
function emptyListText({
  working,
  refilling,
  current,
  failed,
}: {
  readonly working: boolean;
  readonly refilling: boolean;
  readonly current: boolean;
  readonly failed: boolean;
}): ReactNode {
  if (working || refilling || (!current && !failed)) {
    return (
      <>
        <Loader2
          className="mr-2 inline h-4 w-4 animate-spin align-text-bottom text-primary-600"
          aria-hidden="true"
        />
        {refilling && !working
          ? 'The list is being updated. People who fit will show here.'
          : 'The agent is working on this search. People it lists will show here.'}
      </>
    );
  }
  if (!current) return null;
  return 'No one is on the list now. Ask the agent in the chat to find more people.';
}

/**
 * The search's list: its title, how many people, Export CSV, and the table,
 * with a person's panel over it and a confirmation before a removal.
 */
export function CandidateListPane({
  chatId,
  title,
  list,
  expectedCount,
  updating = false,
  working = false,
  refilling = false,
  refillRetry = null,
  current = true,
  filterBar,
}: CandidateListPaneProps) {
  const people = list.list?.people ?? [];
  const { exporting, exportCsv } = useRecruitingExport(chatId);
  const { upgradeOpen } = useRecruitingPass();

  // ---- the person panel ----
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);
  const selected = people.find((person) => person.openalexId === selectedId) ?? null;
  const closePanel = useCallback(() => {
    setSelectedId(null);
    const trigger = returnFocusRef.current;
    returnFocusRef.current = null;
    if (trigger?.isConnected) trigger.focus();
  }, []);
  // The person left the list (removed here, or by the agent): close their panel.
  useEffect(() => {
    if (selectedId != null && list.list != null && selected == null) setSelectedId(null);
  }, [selectedId, selected, list.list]);
  // Another search: nothing of this one's stays open.
  useEffect(() => {
    setSelectedId(null);
  }, [chatId]);

  // ---- removal ----
  const [removing, setRemoving] = useState<RecruitingPerson | null>(null);
  const [removeBusy, setRemoveBusy] = useState(false);
  const { removePerson } = list;
  // Where keyboard focus goes once a removed row is gone: the next row, else the heading.
  const tableRef = useRef<HTMLElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [focusAfterRemoval, setFocusAfterRemoval] = useState<{ index: number } | null>(null);
  useEffect(() => {
    if (focusAfterRemoval == null) return;
    const frame = requestAnimationFrame(() => {
      // The phone rows and the table are both in the page; only one is shown.
      const rows = Array.from(
        tableRef.current?.querySelectorAll<HTMLElement>('[data-row-open]') ?? []
      ).filter((row) => row.offsetParent !== null);
      const next = rows[Math.min(focusAfterRemoval.index, rows.length - 1)];
      (next ?? headingRef.current)?.focus();
      setFocusAfterRemoval(null);
    });
    return () => cancelAnimationFrame(frame);
  }, [focusAfterRemoval, people.length]);

  const confirmRemove = async () => {
    if (removing == null) return;
    const index = people.findIndex((person) => person.openalexId === removing.openalexId);
    setRemoveBusy(true);
    const removed = await removePerson(removing.openalexId);
    setRemoveBusy(false);
    if (!removed) {
      toast.error(`Couldn’t remove ${removing.name}. Please try again.`);
      return;
    }
    setRemoving(null);
    if (selectedId === removing.openalexId) {
      setSelectedId(null);
      returnFocusRef.current = null;
    }
    setFocusAfterRemoval({ index: Math.max(index, 0) });
  };

  // A refill that started takes the line with Try again away: keyboard focus
  // goes to the heading, which says the list is updating.
  const onRetryRefill = async (retry: RefillRetry, button: HTMLElement) => {
    if (!(await retry.onRetry())) return;
    requestAnimationFrame(() => {
      if (!button.isConnected && document.activeElement === document.body) {
        headingRef.current?.focus();
      }
    });
  };

  const onExport = async () => {
    const ok = await exportCsv();
    if (!ok) toast.error('Couldn’t export the list. Please try again.');
  };

  // A free account's list: its top people show, and a row says more fit (never how many).
  const morePeople = list.list?.morePeople === true;
  const showSkeleton =
    list.list == null && (list.status === 'loading' || list.status === 'unknown');
  const count = list.list != null ? people.length : expectedCount;

  const emptyText = emptyListText({
    working,
    refilling,
    current,
    failed: list.status === 'error',
  });

  // The skeleton, the people, or (with nobody to show) a line saying why.
  let tableBody: ReactNode = null;
  if (showSkeleton) {
    tableBody = <CandidateTableSkeleton />;
  } else if (people.length > 0) {
    tableBody = (
      <CandidateTable
        people={people}
        selectedId={selectedId}
        onSelect={(person, trigger) => {
          returnFocusRef.current = trigger;
          setSelectedId(person.openalexId);
        }}
        onRemove={setRemoving}
        onSaveFeedback={list.savePersonFeedback}
      />
    );
  } else if (list.list != null && !morePeople && emptyText != null) {
    tableBody = (
      <output className="block px-4 py-10 text-center text-sm text-gray-500">{emptyText}</output>
    );
  }

  return (
    <div className="relative flex h-full min-h-0 flex-col bg-white">
      <div className="flex shrink-0 items-center gap-3 border-b border-gray-200 px-4 py-2.5">
        <div className="min-w-0 flex-1">
          <h1
            ref={headingRef}
            tabIndex={-1}
            className="truncate text-sm font-semibold text-gray-900 focus:outline-none"
            title={title ?? undefined}
          >
            {title?.trim() || 'Untitled search'}
          </h1>
          {showSkeleton ? (
            <Skeleton className="mt-1 h-3 w-20" />
          ) : (
            <p className="flex items-center gap-1.5 text-xs text-gray-500" aria-live="polite">
              {peopleLabel(count)}
              {updating && (
                <span className="flex items-center gap-1 text-primary-700">
                  <span aria-hidden="true">·</span>
                  <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                  Updating list…
                </span>
              )}
            </p>
          )}
        </div>
        <Button
          variant="outlined"
          size="sm"
          onClick={() => void onExport()}
          disabled={exporting || list.list == null || people.length === 0}
          className="shrink-0 gap-1.5"
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          {exporting ? 'Exporting…' : 'Export CSV'}
        </Button>
      </div>

      {filterBar}

      {list.status === 'error' && (
        <div
          role="alert"
          className="flex shrink-0 items-center justify-between gap-3 border-b border-amber-200 bg-amber-50 px-4 py-2 text-sm text-amber-900"
        >
          <span>
            {list.list == null ? 'Couldn’t load the list.' : 'Couldn’t refresh the list.'}
          </span>
          <Button variant="outlined" size="sm" onClick={list.retry}>
            Try again
          </Button>
        </div>
      )}

      {refillRetry && list.status !== 'error' && (
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-amber-200 bg-amber-50 px-4 py-2 text-sm text-amber-900">
          <div role="alert">
            <p>Couldn’t refill the list.</p>
            {refillRetry.note && <p className="mt-0.5 text-xs">{refillRetry.note}</p>}
          </div>
          {/* Not `disabled` while it is sent: that would drop the keyboard's focus. */}
          <Button
            variant="outlined"
            size="sm"
            aria-disabled={refillRetry.retrying}
            onClick={(event) => void onRetryRefill(refillRetry, event.currentTarget)}
            className={cn('shrink-0', refillRetry.retrying && 'cursor-default opacity-50')}
          >
            Try again
          </Button>
        </div>
      )}

      <div className="relative min-h-0 flex-1">
        {/* Focusable so the keyboard can scroll it sideways on a narrow screen. */}
        <section
          ref={tableRef}
          tabIndex={0}
          aria-label="People on the list"
          className="h-full overflow-auto focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500"
        >
          {tableBody}
          {morePeople && !showSkeleton && (
            // Sticky to the left edge, so it stays in view while the table scrolls sideways.
            <div className="sticky left-0 flex w-full flex-wrap items-center gap-x-4 gap-y-2 border-b border-gray-100 bg-gray-50 px-4 py-3.5">
              <p className="min-w-0 flex-1 text-sm text-gray-700">{MORE_PEOPLE_TEXT}</p>
              <PassOfferButton />
            </div>
          )}
        </section>

        {selected && (
          <CandidatePanel
            person={selected}
            onClose={closePanel}
            onRemove={setRemoving}
            onFindEmail={list.findEmail}
            onSaveFeedback={list.savePersonFeedback}
            escapeSuspended={removing != null || upgradeOpen}
          />
        )}
      </div>

      <RemovePersonDialog
        lockedList={list.list != null && !list.list.fullAccess}
        person={removing}
        removing={removeBusy}
        onCancel={() => setRemoving(null)}
        onConfirm={() => void confirmRemove()}
      />
    </div>
  );
}
