'use client';

import { useRef, type ReactNode, type RefObject } from 'react';
import { Loader2 } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { RemovePersonDialog } from '@/components/modals/Recruiting/RemovePersonDialog';
import { Button } from '@/components/ui/Button';
import { useRecruitingExport, type UseRecruitingListResult } from '@/hooks/useRecruitingList';
import type { RecruitingPerson } from '@/types/recruiting';
import { cn } from '@/utils/styles';
import { CandidateCards, CandidateCardsSkeleton } from './CandidateCards';
import { CandidateListToolbar, SelectionBar } from './CandidateListToolbar';
import { CandidatePanel } from './CandidatePanel';
import { MORE_PEOPLE_TEXT } from './pass/limitCopy';
import { PassOfferButton } from './pass/PassOffer';
import { useRecruitingPass } from './pass/RecruitingPassContext';
import { useFindEmails } from './useEmailLookup';
import { useListPages } from './useListPages';
import { usePeopleRemoval } from './usePeopleRemoval';
import { usePeopleSelection } from './usePeopleSelection';
import { usePersonPanel } from './usePersonPanel';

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

/** Whether everyone on the page is ticked, or some; null with nobody on it. */
function checkedState(
  onPage: readonly RecruitingPerson[],
  checkedIds: ReadonlySet<string>
): boolean | 'some' | null {
  if (onPage.length === 0) return null;
  const count = onPage.filter((person) => checkedIds.has(person.openalexId)).length;
  if (count === 0) return false;
  return count === onPage.length ? true : 'some';
}

const WARNING_BAR =
  'flex shrink-0 items-center justify-between gap-3 border-b border-amber-200 bg-amber-50 px-4 py-2 text-sm text-amber-900';

function ListErrorBar({
  loaded,
  onRetry,
}: {
  /** An older copy of the list is on screen. */
  readonly loaded: boolean;
  readonly onRetry: () => void;
}) {
  return (
    <div role="alert" className={WARNING_BAR}>
      <span>{loaded ? 'Couldn’t refresh the list.' : 'Couldn’t load the list.'}</span>
      <Button variant="outlined" size="sm" onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}

function RefillRetryBar({
  retry,
  headingRef,
}: {
  readonly retry: RefillRetry;
  readonly headingRef: RefObject<HTMLElement | null>;
}) {
  // A refill that started takes the line with Try again away: keyboard focus
  // goes to the heading, which says the list is updating.
  const onRetry = async (button: HTMLElement) => {
    if (!(await retry.onRetry())) return;
    requestAnimationFrame(() => {
      if (!button.isConnected && document.activeElement === document.body) {
        headingRef.current?.focus();
      }
    });
  };
  return (
    <div className={WARNING_BAR}>
      <div role="alert">
        <p>Couldn’t refill the list.</p>
        {retry.note && <p className="mt-0.5 text-xs">{retry.note}</p>}
      </div>
      {/* Not `disabled` while it is sent: that would drop the keyboard's focus. */}
      <Button
        variant="outlined"
        size="sm"
        aria-disabled={retry.retrying}
        onClick={(event) => void onRetry(event.currentTarget)}
        className={cn('shrink-0', retry.retrying && 'cursor-default opacity-50')}
      >
        Try again
      </Button>
    </div>
  );
}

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
  const listRef = useRef<HTMLElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  const { sort, onSort, ordered, onPage, pages, showIndex } = useListPages(chatId, people, listRef);
  const panel = usePersonPanel(chatId, ordered, list.list != null, listRef, showIndex);
  const {
    ids: checkedIds,
    selected: checked,
    setChecked,
    clear,
  } = usePeopleSelection(chatId, people);
  const { findEmails, locked: emailLocked } = useFindEmails(chatId, list.findEmail);
  const toLookUp = checked.filter((person) => person.emailStatus === 'none');
  const { removePerson } = list;
  const removal = usePeopleRemoval({ chatId, removePerson, people, onPage, listRef, headingRef });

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
          openId: panel.openId,
          onOpen: panel.open,
          checkedIds,
          onCheck: (person, on) => setChecked([person], on),
          onRemove: (person) => removal.ask([person]),
          onFindEmail: (person) => void findEmails([person]),
          onSaveFeedback: list.savePersonFeedback,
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
    onRemove: () => removal.ask(checked),
    onClear: () => {
      clear();
      // Its button goes with the selection.
      headingRef.current?.focus();
    },
  };

  return (
    <div className="flex h-full min-h-0 flex-col bg-white">
      <CandidateListToolbar
        headingRef={headingRef}
        count={showSkeleton && expectedCount === 0 ? null : count}
        updating={updating}
        pageChecked={checkedState(onPage, checkedIds)}
        onCheckPage={(on) => setChecked(onPage, on)}
        selection={selection}
        sort={sort}
        onSort={onSort}
        pages={pages}
        exporting={exporting}
        onExport={people.length > 0 ? () => void onExport() : null}
      />

      {filterBar}

      {list.status === 'error' && <ListErrorBar loaded={list.list != null} onRetry={list.retry} />}

      {refillRetry && list.status !== 'error' && (
        <RefillRetryBar retry={refillRetry} headingRef={headingRef} />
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
      {panel.person && (
        <CandidatePanel
          person={panel.person}
          openings={panel.openings}
          position={panel.position}
          onPrevious={panel.onPrevious}
          onNext={panel.onNext}
          onClose={panel.close}
          onRemove={(person) => removal.ask([person])}
          onFindEmail={list.findEmail}
          onSaveFeedback={list.savePersonFeedback}
          escapeSuspended={removal.removing != null || upgradeOpen}
        />
      )}

      <RemovePersonDialog
        lockedList={list.list != null && !list.list.fullAccess}
        people={removal.removing}
        removing={removal.busy}
        onCancel={removal.cancel}
        onConfirm={() => void removal.confirm()}
      />
    </div>
  );
}
