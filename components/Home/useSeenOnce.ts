'use client';

import { useEffect, useRef } from 'react';
import { useScrollContainer } from '@/contexts/ScrollContainerContext';

/**
 * Calls `onSeen` the first time the element it is attached to is wholly on
 * screen, then stops watching. Put it on something short, such as a heading.
 */
export function useSeenOnce<Element extends HTMLElement>(onSeen: () => void) {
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
      { root: scrollContainerRef?.current ?? null, threshold: 1 }
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [scrollContainerRef]);

  return ref;
}
