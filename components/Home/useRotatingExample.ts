'use client';

import { useEffect, useState } from 'react';
import { useMediaQuery } from '@/hooks/useMediaQuery';

const FIRST_CHAR_MS = 250;
const CHAR_MS = 34;
const HOLD_MS = 2800;
const STILL_SWAP_MS = 4500;

/**
 * Cycles through examples for a placeholder: typed out a character at a
 * time, or, under reduced motion, swapped whole every few seconds. Returns
 * the text to show and the example it belongs to (what an empty send uses).
 * Call `stop` when the box gets focus: the example then holds for good, so
 * it doesn't start moving again behind someone who clicked away. A single
 * example has nothing to cycle to: it shows whole, and stays.
 */
export function useRotatingExample(examples: readonly string[]): {
  placeholder: string;
  example: string;
  stop: () => void;
} {
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)') === true;
  const [paused, setPaused] = useState(false);
  const stop = () => setPaused(true);
  const [index, setIndex] = useState(0);
  const [chars, setChars] = useState(0);
  const example = examples[index] ?? '';
  const still = paused || examples.length < 2;

  useEffect(() => {
    if (still) return;
    if (reducedMotion) {
      const timer = setTimeout(() => setIndex((i) => (i + 1) % examples.length), STILL_SWAP_MS);
      return () => clearTimeout(timer);
    }
    if (chars < example.length) {
      const timer = setTimeout(() => setChars((c) => c + 1), chars === 0 ? FIRST_CHAR_MS : CHAR_MS);
      return () => clearTimeout(timer);
    }
    const timer = setTimeout(() => {
      setIndex((i) => (i + 1) % examples.length);
      setChars(0);
    }, HOLD_MS);
    return () => clearTimeout(timer);
  }, [still, reducedMotion, chars, example.length, examples.length]);

  if (reducedMotion || still) return { placeholder: example, example, stop };
  const typing = chars < example.length;
  return { placeholder: example.slice(0, chars) + (typing ? '▍' : ''), example, stop };
}
