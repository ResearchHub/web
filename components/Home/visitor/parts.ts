import { STEP_COUNT } from './content';

/** The page's width and its margins. */
export const FRAME = 'mx-auto max-w-[1680px] px-5 tablet:px-10 right-sidebar:px-16';

/*
 * The square and its words, in three layouts:
 * - from 1100px: a word to the square's left and the explanation to its right;
 * - a landscape tablet or window (768 to 1099px wide): the square, and beside
 *   it the word over the explanation, the pair centred;
 * - narrower or upright: one column (`--col`), centred, as wide as the
 *   square, and the square small enough for the tallest step's words to fit
 *   under it. Where that would make the words narrower than 340px (a short
 *   screen), the column stays 340px or the screen's width, and the square
 *   keeps to its left edge: everything in the column starts at one left
 *   edge. Nothing in the column shrinks to make room.
 * The tabs always keep a clear gap under the header.
 */

/** The frame around the square and its words. */
export const SQUARE_GRID = [
  'flex flex-col items-center gap-y-4 pb-16 pt-[124px] [&>*]:shrink-0 [@media(max-width:767px)_and_(max-height:720px)]:gap-y-3',
  '[--side:min(100vw-40px,max(240px,100svh-500px))] [--col:max(var(--side),min(100vw-40px,340px))]',
  'tablet:[--side:min(100vw-80px,560px,max(240px,100svh-500px))] tablet:[--col:max(var(--side),min(100vw-80px,340px))]',
  '[@media(min-width:768px)_and_(max-width:1099px)_and_(orientation:landscape)]:grid [@media(min-width:768px)_and_(max-width:1099px)_and_(orientation:landscape)]:h-auto [@media(min-width:768px)_and_(max-width:1099px)_and_(orientation:landscape)]:grid-cols-[var(--side)_minmax(0,20rem)] [@media(min-width:768px)_and_(max-width:1099px)_and_(orientation:landscape)]:grid-rows-[minmax(0,1fr)_auto_auto] [@media(min-width:768px)_and_(max-width:1099px)_and_(orientation:landscape)]:justify-center [@media(min-width:768px)_and_(max-width:1099px)_and_(orientation:landscape)]:items-stretch [@media(min-width:768px)_and_(max-width:1099px)_and_(orientation:landscape)]:gap-x-10 [@media(min-width:768px)_and_(max-width:1099px)_and_(orientation:landscape)]:gap-y-4 [@media(min-width:768px)_and_(max-width:1099px)_and_(orientation:landscape)]:[--side:min(100vw-440px,100svh-248px)]',
  'right-sidebar:grid right-sidebar:items-stretch right-sidebar:grid-cols-[1fr_var(--side)_1fr] right-sidebar:content-center right-sidebar:gap-x-12 right-sidebar:gap-y-4 right-sidebar:pb-[70px] right-sidebar:pt-[128px] right-sidebar:[--side:min(41vw,66svh,100svh-260px)]',
].join(' ');

/** The square: on top, or on the left, or in the middle. */
export const AT_SQUARE =
  'mr-[calc(var(--col)-var(--side))] [@media(min-width:768px)_and_(max-width:1099px)_and_(orientation:landscape)]:mr-0 right-sidebar:mr-0 [@media(min-width:768px)_and_(max-width:1099px)_and_(orientation:landscape)]:col-start-1 [@media(min-width:768px)_and_(max-width:1099px)_and_(orientation:landscape)]:row-start-1 [@media(min-width:768px)_and_(max-width:1099px)_and_(orientation:landscape)]:row-span-2 right-sidebar:col-start-2 right-sidebar:row-start-1';

/** Under the square. */
export const AT_UNDER =
  'w-[--col] [@media(min-width:768px)_and_(max-width:1099px)_and_(orientation:landscape)]:w-auto [@media(min-width:768px)_and_(max-width:1099px)_and_(orientation:landscape)]:col-start-1 [@media(min-width:768px)_and_(max-width:1099px)_and_(orientation:landscape)]:row-start-3 right-sidebar:w-auto right-sidebar:col-start-2 right-sidebar:row-start-2';

/** The step's word: under the square, or over the explanation, or to the square's left. */
export const AT_WORD =
  'w-[--col] min-w-0 [@media(min-width:768px)_and_(max-width:1099px)_and_(orientation:landscape)]:w-auto [@media(min-width:768px)_and_(max-width:1099px)_and_(orientation:landscape)]:col-start-2 [@media(min-width:768px)_and_(max-width:1099px)_and_(orientation:landscape)]:row-start-1 [@media(min-width:768px)_and_(max-width:1099px)_and_(orientation:landscape)]:self-end right-sidebar:w-auto right-sidebar:col-start-1 right-sidebar:row-start-1 right-sidebar:self-end';

/** The explanation: last, or under the word, or to the square's right. */
export const AT_TEXT =
  'w-[--col] min-w-0 [@media(min-width:768px)_and_(max-width:1099px)_and_(orientation:landscape)]:w-auto [@media(min-width:768px)_and_(max-width:1099px)_and_(orientation:landscape)]:col-start-2 [@media(min-width:768px)_and_(max-width:1099px)_and_(orientation:landscape)]:row-start-2 right-sidebar:w-auto right-sidebar:col-start-3 right-sidebar:row-start-1 right-sidebar:self-end';

/** The one word for a step. */
export const WORD =
  'text-[36px] tablet:text-[44px] font-semibold leading-[0.8] tracking-[-0.05em] right-sidebar:text-[clamp(64px,6.6vw,116px)] right-sidebar:leading-[0.74]';

export const LAST = STEP_COUNT - 1;

export const FADE = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: 0.4, delay: 0.1 } },
  exit: { opacity: 0, transition: { duration: 0.15 } },
} as const;
