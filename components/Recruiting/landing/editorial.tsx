import type { ReactNode } from 'react';
import { Bricolage_Grotesque } from 'next/font/google';
import { cn } from '@/utils/styles';

/**
 * The landing page's look: warm paper, a heavy display face and a highlighter.
 * The paper and the face are the family style of ResearchHub's product pages
 * (Lab Notes, /consciousness); the marked-up papers are this page's own.
 */

/** The display face, for headings and the large numerals. */
export const display = Bricolage_Grotesque({
  subsets: ['latin'],
  weight: ['600', '700'],
  display: 'swap',
});

/** A heading in the display face. */
export const HEADING = cn(display.className, 'font-bold tracking-[-0.03em] text-gray-900');

const GRAIN =
  "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='200' height='200'><filter id='g'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 .3 0 0 0 0 .24 0 0 0 0 .15 0 0 0 .5 0'/></filter><rect width='100%' height='100%' filter='url(%23g)'/></svg>\")";

/** A cream ground with a film of grain. Put it inside a `relative isolate` parent. */
export function PaperGround() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 -z-10 bg-[#f7f1e6] bg-[radial-gradient(60%_55%_at_50%_100%,rgb(244_201_93/0.35),transparent_75%)]"
    >
      <span
        className="absolute inset-0 opacity-20 mix-blend-multiply"
        style={{ backgroundImage: GRAIN }}
      />
    </div>
  );
}

/** Words run over with a highlighter, across line breaks too. Decoration only. */
export function Highlight({ children }: { readonly children: ReactNode }) {
  return (
    <span className="box-decoration-clone bg-[linear-gradient(transparent_12%,#ffe08a_12%,#ffe08a_88%,transparent_88%)] pl-[0.1em] -ml-[0.1em]">
      {children}
    </span>
  );
}
