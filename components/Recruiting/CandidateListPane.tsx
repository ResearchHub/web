'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Download } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { RemovePersonDialog } from '@/components/modals/Recruiting/RemovePersonDialog';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { useRecruitingExport, type UseRecruitingListResult } from '@/hooks/useRecruitingList';
import type { RecruitingPerson } from '@/types/recruiting';
import { CandidatePanel } from './CandidatePanel';
import { CandidateTable, CandidateTableSkeleton } from './CandidateTable';
import { useRecruitingPass } from './pass/RecruitingPassContext';
import { peopleLabel } from './personFormat';

interface CandidateListPaneProps {
  readonly chatId: number;
  readonly title: string | null;
  readonly list: UseRecruitingListResult;
  /** The chat's own count, shown while the list itself loads. */
  readonly expectedCount: number;
}

/**
 * The search's list: its title, how many people, Export CSV, and the table,
 * with a person's panel over it and a confirmation before a removal.
 */
export function CandidateListPane({ chatId, title, list, expectedCount }: CandidateListPaneProps) {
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

  const onExport = async () => {
    const ok = await exportCsv();
    if (!ok) toast.error('Couldn’t export the list. Please try again.');
  };

  const showSkeleton =
    list.list == null && (list.status === 'loading' || list.status === 'unknown');
  const count = list.list != null ? people.length : expectedCount;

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
            <p className="text-xs text-gray-500" aria-live="polite">
              {peopleLabel(count)}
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

      <div className="relative min-h-0 flex-1">
        {/* Focusable so the keyboard can scroll it sideways on a narrow screen. */}
        <section
          ref={tableRef}
          tabIndex={0}
          aria-label="People on the list"
          className="h-full overflow-auto focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500"
        >
          {showSkeleton ? (
            <CandidateTableSkeleton />
          ) : people.length > 0 ? (
            <CandidateTable
              people={people}
              selectedId={selectedId}
              onSelect={(person, trigger) => {
                returnFocusRef.current = trigger;
                setSelectedId(person.openalexId);
              }}
              onRemove={setRemoving}
            />
          ) : list.list != null ? (
            <p className="px-4 py-10 text-center text-sm text-gray-500">
              No one is on the list now. Ask the agent in the chat to find more people.
            </p>
          ) : null}
        </section>

        {selected && (
          <CandidatePanel
            person={selected}
            onClose={closePanel}
            onRemove={setRemoving}
            onFindEmail={list.findEmail}
            escapeSuspended={removing != null || upgradeOpen}
          />
        )}
      </div>

      <RemovePersonDialog
        person={removing}
        removing={removeBusy}
        onCancel={() => setRemoving(null)}
        onConfirm={() => void confirmRemove()}
      />
    </div>
  );
}
