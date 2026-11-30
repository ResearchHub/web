'use client';

import { useEffect, useRef, useState, type RefObject } from 'react';
import { toast } from 'react-hot-toast';
import type { RecruitingPerson } from '@/types/recruiting';

interface PeopleRemoval {
  readonly chatId: number;
  readonly removePerson: (openalexId: string) => Promise<boolean>;
  readonly people: readonly RecruitingPerson[];
  readonly onPage: readonly RecruitingPerson[];
  readonly listRef: RefObject<HTMLElement | null>;
  readonly headingRef: RefObject<HTMLElement | null>;
}

/** Taking one person or several off the list, once confirmed. */
export function usePeopleRemoval({
  chatId,
  removePerson,
  people,
  onPage,
  listRef,
  headingRef,
}: PeopleRemoval) {
  /** Who the confirmation is about; null while it is closed. */
  const [removing, setRemoving] = useState<readonly RecruitingPerson[] | null>(null);
  const [busy, setBusy] = useState(false);
  // The open search, for a removal that finishes after the user moved on.
  const chatIdRef = useRef(chatId);
  chatIdRef.current = chatId;
  useEffect(() => setRemoving(null), [chatId]);

  // Where keyboard focus goes once a removed card is gone: the next card, else the heading.
  const [focusNext, setFocusNext] = useState<{ index: number } | null>(null);
  useEffect(() => {
    if (focusNext == null) return;
    const frame = requestAnimationFrame(() => {
      const rows = listRef.current?.querySelectorAll<HTMLElement>('[data-row-open]') ?? [];
      const next = rows[Math.min(focusNext.index, rows.length - 1)];
      (next ?? headingRef.current)?.focus();
      setFocusNext(null);
    });
    return () => cancelAnimationFrame(frame);
  }, [focusNext, people.length, listRef, headingRef]);

  const confirm = async () => {
    if (removing == null) return;
    const ids = new Set(removing.map((person) => person.openalexId));
    const index = onPage.findIndex((person) => ids.has(person.openalexId));
    const kept: RecruitingPerson[] = [];
    setBusy(true);
    // In turn: each answer says which version of the list it left.
    for (const person of removing) {
      if (!(await removePerson(person.openalexId))) kept.push(person);
      if (chatIdRef.current !== chatId) break;
    }
    setBusy(false);
    if (chatIdRef.current !== chatId) return;
    if (kept.length > 0) {
      const who = kept.length === 1 ? kept[0].name : `${kept.length} people`;
      toast.error(`Couldn’t remove ${who}. Please try again.`);
    }
    if (kept.length === removing.length) return;
    setRemoving(null);
    setFocusNext({ index: Math.max(index, 0) });
  };

  return { removing, ask: setRemoving, cancel: () => setRemoving(null), busy, confirm };
}
