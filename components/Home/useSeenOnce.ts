'use client';

import { useEffect, useRef } from 'react';
import { useScrollContainer } from '@/contexts/ScrollContainerContext';

/**
 * Calls `onSeen` the first time the element it is attached to is wholly on
 * screen, then stops watching. Put it on something short, such as a heading.
 * With `near` (a root margin such as '400px 0px'), it calls it once any part
 * of the element comes within that margin instead, as for loading a section
 * just before it shows.
 */
export function useSeenOnce<Element extends HTMLElement>(onSeen: () => void, near?: string) {
  const ref = useRef<Element>(null);
  const scrollContainerRef = useScrollContainer();
  const onSeenRef = useRef(onSeen);
  useEffect(() => {
    onSeenRef.current = onSeen;
  });

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        onSeenRef.current();
      },
      {
        root: scrollContainerRef?.current ?? null,
        threshold: near ? 0 : 1,
        rootMargin: near ?? '0px',
      }
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [scrollContainerRef, near]);

  return ref;
}
