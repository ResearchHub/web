'use client';

import { useEffect, useRef, useState, type RefObject } from 'react';
import { LAST } from './parts';

/**
 * Approving, and starting over. `approved` is where the blue was when the
 * visitor approved, as a clip path: the blue grows to fill the page from there.
 */
export function useApproval({
  step,
  field,
  onRestart,
}: {
  readonly step: number;
  /** The prompt's field, which gets the focus when the visitor starts over. */
  readonly field: RefObject<HTMLElement | null>;
  readonly onRestart: () => void;
}) {
  const stage = useRef<HTMLDivElement>(null);
  const blue = useRef<HTMLDivElement>(null);
  const [approved, setApproved] = useState<string | null>(null);

  // Going back to an earlier step takes the approval back.
  if (approved && step < LAST) setApproved(null);

  const approve = () => {
    if (!stage.current || !blue.current) return;
    const page = stage.current.getBoundingClientRect();
    const box = blue.current.getBoundingClientRect();
    const edges = [
      box.top - page.top,
      page.right - box.right,
      page.bottom - box.bottom,
      box.left - page.left,
    ];
    setApproved(`inset(${edges.map((edge) => `${Math.round(edge)}px`).join(' ')})`);
  };

  // The field may only be there at the first step, so it gets the focus on arrival.
  const writing = useRef(false);
  const restart = () => {
    writing.current = true;
    onRestart();
  };
  useEffect(() => {
    if (step > 0 || !writing.current) return;
    writing.current = false;
    field.current?.focus({ preventScroll: true });
  }, [step, field]);

  return { stage, blue, approved, approve, restart };
}
