'use client';

import { useRef } from 'react';

/** The page's scrollport and the shell around it, which the phone's top bar follows. */
export function usePageLayoutState() {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const shellRef = useRef<HTMLDivElement>(null);
  return { scrollContainerRef, shellRef };
}
