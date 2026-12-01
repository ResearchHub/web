import { Bricolage_Grotesque } from 'next/font/google';
import { cn } from '@/utils/styles';

/** The display face, for headings and large numerals. */
const display = Bricolage_Grotesque({ subsets: ['latin'], weight: '700', display: 'swap' });

/** Headings and large numerals in the display face. */
export const HEADING = cn(display.className, 'font-bold text-gray-900');

/** A section's heading. */
export const SECTION_HEADING = cn(
  HEADING,
  'text-balance text-center text-[2rem] leading-[1.15] tracking-[-0.8px]'
);

/** A white card raised off the page. */
export const RAISED_CARD =
  'rounded-2xl border border-gray-200 bg-white shadow-[0_24px_60px_rgb(17_24_39/0.1)]';

/** The page's primary action, at the hero's size. */
export const PRIMARY_ACTION =
  'h-12 gap-2 rounded-[10px] bg-primary-600 px-[22px] text-[15px] font-semibold hover:bg-primary-700';

/** A small rounded label. */
export const CHIP = 'inline-flex items-center rounded-full px-2.5 py-[3px] text-xs font-medium';
