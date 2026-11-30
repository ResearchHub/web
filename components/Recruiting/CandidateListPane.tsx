'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { RemovePersonDialog } from '@/components/modals/Recruiting/RemovePersonDialog';
import { Button } from '@/components/ui/Button';
import { useRecruitingExport, type UseRecruitingListResult } from '@/hooks/useRecruitingList';
import type { RecruitingPerson } from '@/types/recruiting';
import { cn } from '@/utils/styles';
import { CandidateCards, CandidateCardsSkeleton } from './CandidateCards';
import { CandidateListToolbar, EMAIL_LOOKUP_MAX, SelectionBar } from './CandidateListToolbar';
import { CandidatePanel } from './CandidatePanel';
import { DEFAULT_SORT, PEOPLE_PER_PAGE, sortPeople, type CandidateSort } from './listOrder';
import { MORE_PEOPLE_TEXT } from './pass/limitCopy';
import { PassOfferButton } from './pass/PassOffer';
import { useRecruitingPass } from './pass/RecruitingPassContext';
import { useEmailLookup } from './useEmailLookup';
import { usePeopleSelection } from './usePeopleSelection';

interface CandidateListPaneProps {
  readonly chatId: number;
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
  /** Shown between the toolbar and the cards: the filters in force, when the rail is hidden. */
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

const NOBODY: RecruitingPerson[] = [];

/**
 * The search's list: its toolbar (how many people, the order, the page,
 * Export CSV, and what can be done with the people ticked), a card per
 * person, a person's panel over the page, and a confirmation before a
 * removal. The order and the pages are this page's own: the server sends the
 * whole list at once.
 */
export function CandidateListPane({
  chatId,
  list,
  expectedCount,
  updating = false,
  working = false,
  refilling = false,
  refillRetry = null,
  current = true,
  filterBar,
}: CandidateListPaneProps) {
  const people: readonly RecruitingPerson[] = list.list?.people ?? NOBODY;
  const { exporting, exportCsv } = useRecruitingExport(chatId);
  const { upgradeOpen } = useRecruitingPass();
  // The open search, for work that finishes after the user moved on.
  const chatIdRef = useRef(chatId);
  chatIdRef.current = chatId;

  // ---- order and pages ----
  const [sort, setSort] = useState<CandidateSort>(DEFAULT_SORT);
  const [wantedPage, setPage] = useState(0);
  const ordered = useMemo(() => sortPeople(people, sort), [people, sort]);
  const pageCount = Math.max(1, Math.ceil(ordered.length / PEOPLE_PER_PAGE));
  const page = Math.min(wantedPage, pageCount - 1);
  const pageStart = page * PEOPLE_PER_PAGE;
  const onPage = ordered.slice(pageStart, pageStart + PEOPLE_PER_PAGE);
  const listRef = useRef<HTMLElement>(null);
  const goToPage = (next: number) => {
    setPage(next);
    listRef.current?.scrollTo({ top: 0 });
  };
  const onSort = (next: CandidateSort) => {
    setSort(next);
    goToPage(0);
  };
  useEffect(() => {
    setSort(DEFAULT_SORT);
    setPage(0);
  }, [chatId]);

  // ---- the person panel ----
  const [selectedId, setSelectedId] = useState<string | null>(null);
  // Bumped by each opening, which moves focus into the panel; stepping from
  // one person to the next leaves it on the arrow.
  const [openings, setOpenings] = useState(0);
  const selectedIndex = ordered.findIndex((person) => person.openalexId === selectedId);
  const selected = selectedIndex < 0 ? null : ordered[selectedIndex];
  const openPanel = (person: RecruitingPerson) => {
    setSelectedId(person.openalexId);
    setOpenings((count) => count + 1);
  };
  const closePanel = useCallback(() => {
    const id = selectedId;
    setSelectedId(null);
    const rows = Array.from(
      listRef.current?.querySelectorAll<HTMLElement>('[data-row-open]') ?? []
    );
    rows.find((row) => row.dataset.rowOpen === id)?.focus();
  }, [selectedId]);
  /** Shows the person at `index` of the whole list, turning to their page. */
  const stepTo = (index: number) => {
    setSelectedId(ordered[index].openalexId);
    setPage(Math.floor(index / PEOPLE_PER_PAGE));
  };
  // The person left the list (removed here, or by the agent): close their panel.
  useEffect(() => {
    if (selectedId != null && list.list != null && selected == null) setSelectedId(null);
  }, [selectedId, selected, list.list]);
  // Another search: nothing of this one's stays open.
  useEffect(() => {
    setSelectedId(null);
  }, [chatId]);

  // ---- people ticked ----
  const {
    ids: checkedIds,
    selected: checked,
    setChecked,
    clear,
  } = usePeopleSelection(chatId, people);
  const checkedOnPage = onPage.filter((person) => checkedIds.has(person.openalexId)).length;

  // ---- emails ----
  const { lookUp, locked: emailLocked, openUpgrade } = useEmailLookup(list.findEmail);
  const toLookUp = checked.filter((person) => person.emailStatus === 'none');

  /** One request per person, in turn, until one is refused for a reason the rest share. */
  const findEmails = async (wanted: readonly RecruitingPerson[]) => {
    if (emailLocked) {
      openUpgrade();
      return;
    }
    const failures = new Set<string>();
    for (const person of wanted.slice(0, EMAIL_LOOKUP_MAX)) {
      const result = await lookUp(person.openalexId);
      if (chatIdRef.current !== chatId) return;
      if (result.ok) continue;
      if (result.message) failures.add(result.message);
      if (result.stop) break;
    }
    failures.forEach((message) => toast.error(message));
  };

  // ---- removal ----
  const [removing, setRemoving] = useState<readonly RecruitingPerson[] | null>(null);
  const [removeBusy, setRemoveBusy] = useState(false);
  const { removePerson } = list;
  useEffect(() => setRemoving(null), [chatId]);
  // Where keyboard focus goes once a removed card is gone: the next card, else the heading.
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [focusAfterRemoval, setFocusAfterRemoval] = useState<{ index: number } | null>(null);
  useEffect(() => {
    if (focusAfterRemoval == null) return;
    const frame = requestAnimationFrame(() => {
      const rows = listRef.current?.querySelectorAll<HTMLElement>('[data-row-open]') ?? [];
      const next = rows[Math.min(focusAfterRemoval.index, rows.length - 1)];
      (next ?? headingRef.current)?.focus();
      setFocusAfterRemoval(null);
    });
    return () => cancelAnimationFrame(frame);
  }, [focusAfterRemoval, people.length]);

  const confirmRemove = async () => {
    if (removing == null) return;
    const ids = new Set(removing.map((person) => person.openalexId));
    const index = onPage.findIndex((person) => ids.has(person.openalexId));
    const kept: RecruitingPerson[] = [];
    setRemoveBusy(true);
    // In turn: each answer says which version of the list it left.
    for (const person of removing) {
      if (!(await removePerson(person.openalexId))) kept.push(person);
      if (chatIdRef.current !== chatId) break;
    }
    setRemoveBusy(false);
    if (chatIdRef.current !== chatId) return;
    if (kept.length > 0) {
      const who = kept.length === 1 ? kept[0].name : `${kept.length} people`;
      toast.error(`Couldn’t remove ${who}. Please try again.`);
    }
    if (kept.length === removing.length) return;
    setRemoving(null);
    if (selectedId != null && ids.has(selectedId)) setSelectedId(null);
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
  let body: ReactNode = null;
  if (showSkeleton) {
    body = <CandidateCardsSkeleton />;
  } else if (people.length > 0) {
    body = (
      <CandidateCards
        people={onPage}
        actions={{
          openId: selectedId,
          onOpen: openPanel,
          checkedIds,
          onCheck: (person, on) => setChecked([person], on),
          onRemove: (person) => setRemoving([person]),
          onFindEmail: (person) => void findEmails([person]),
          emailLocked,
        }}
      />
    );
  } else if (list.list != null && !morePeople && emptyText != null) {
    body = (
      <output className="block px-4 py-10 text-center text-sm text-gray-500">{emptyText}</output>
    );
  }

  const selection = {
    count: checked.length,
    emailable: toLookUp.length,
    emailLocked,
    onFindEmails: () => void findEmails(toLookUp),
    onRemove: () => setRemoving(checked),
    onClear: () => {
      clear();
      // Its button goes with the selection.
      headingRef.current?.focus();
    },
  };

  let pageChecked: boolean | 'some' | null = null;
  if (onPage.length > 0) {
    pageChecked = checkedOnPage === onPage.length;
    if (!pageChecked && checkedOnPage > 0) pageChecked = 'some';
  }

  return (
    <div className="flex h-full min-h-0 flex-col bg-white">
      <CandidateListToolbar
        headingRef={headingRef}
        count={showSkeleton && expectedCount === 0 ? null : count}
        updating={updating}
        pageChecked={pageChecked}
        onCheckPage={(on) => setChecked(onPage, on)}
        selection={selection}
        sort={sort}
        onSort={onSort}
        pages={
          pageCount > 1
            ? {
                first: pageStart + 1,
                last: pageStart + onPage.length,
                onPrevious: page > 0 ? () => goToPage(page - 1) : null,
                onNext: page < pageCount - 1 ? () => goToPage(page + 1) : null,
              }
            : null
        }
        exporting={exporting}
        onExport={people.length > 0 ? () => void onExport() : null}
      />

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

      <section
        ref={listRef}
        tabIndex={0}
        aria-label="People on the list"
        className="relative min-h-0 flex-1 overflow-y-auto focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500"
      >
        {body}
        {morePeople && !showSkeleton && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-gray-200 bg-gray-50 px-4 py-3.5 tablet:px-5">
            <p className="min-w-0 flex-1 text-sm text-gray-700">{MORE_PEOPLE_TEXT}</p>
            <PassOfferButton />
          </div>
        )}
      </section>

      <SelectionBar selection={selection} />

      {/* Over the cards and the chat: placed by the page's own box, not this pane's. */}
      {selected && (
        <CandidatePanel
          person={selected}
          openings={openings}
          position={`${selectedIndex + 1} of ${ordered.length}`}
          onPrevious={selectedIndex > 0 ? () => stepTo(selectedIndex - 1) : null}
          onNext={selectedIndex < ordered.length - 1 ? () => stepTo(selectedIndex + 1) : null}
          onClose={closePanel}
          onRemove={(person) => setRemoving([person])}
          onFindEmail={list.findEmail}
          escapeSuspended={removing != null || upgradeOpen}
        />
      )}

      <RemovePersonDialog
        lockedList={list.list != null && !list.list.fullAccess}
        people={removing}
        removing={removeBusy}
        onCancel={() => setRemoving(null)}
        onConfirm={() => void confirmRemove()}
      />
    </div>
  );
}
