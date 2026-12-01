import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import { DEFAULT_HERO, HEROES, HERO_IDS } from '../art/heroes';
import { ScaledFrame } from '../components/ScaledFrame';

export const metadata: Metadata = {
  title: 'Lost Light: hero options',
  robots: { index: false, follow: false },
};

/**
 * Design review: the hero's candidate figures, side by side, each running
 * live at a desktop and a phone size. `?lostlight-motion=reduce` shows every
 * one as its still, and `?lostlight-t=<seconds>` holds each at that moment.
 */
export default async function LostlightHeroesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const pass = new URLSearchParams();
  for (const key of ['lostlight-motion', 'lostlight-t', 'lostlight-art']) {
    const value = params[key];
    if (typeof value === 'string') pass.set(key, value);
  }
  const query = pass.size > 0 ? `?${pass}` : '';

  return (
    <div className="mx-auto w-full max-w-[1500px] px-5 pb-28 pt-10 tablet:px-10">
      <Link
        href="/lostlight"
        className="inline-flex items-center gap-2 text-[14px] text-[var(--ll-soft)] hover:text-[var(--ll-text)]"
      >
        <ArrowLeft aria-hidden className="h-4 w-4" />
        The page
      </Link>
      <h1 className="ll-display mt-6 text-[clamp(40px,5vw,72px)] leading-none">
        Hero <em>options</em>
      </h1>
      <p className="ll-prose mt-5 max-w-[42em]">
        The figure on the page now and twenty-three new ones, each running live at desktop and phone
        size. Move over them: each answers the pointer. Everything under the hero stays the same
        whichever is chosen.
      </p>

      <ol className="mt-14 space-y-20">
        {HERO_IDS.map((id) => {
          const hero = HEROES[id];
          return (
            <li key={id} id={id} className="scroll-mt-8">
              <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4 border-t border-[color:var(--ll-line-2)] pt-5">
                <div className="max-w-[46em]">
                  <p className="ll-label text-[var(--ll-accent)]">
                    {hero.letter === 'Now' ? 'On the page now' : `Option ${hero.letter}`}
                    {id === DEFAULT_HERO && hero.letter !== 'Now' && (
                      <span className="text-[var(--ll-mute)]"> · on the page now</span>
                    )}
                  </p>
                  <h2 className="ll-display mt-2 text-[36px] leading-none tablet:text-[44px]">
                    {hero.name}
                  </h2>
                  <p className="mt-3 text-[16px] leading-[1.5] text-[var(--ll-text)]">
                    {hero.idea}
                  </p>
                  <p className="mt-1.5 text-[14.5px] leading-[1.5] text-[var(--ll-mute)]">
                    Pointer: {hero.pointer}
                  </p>
                </div>
                <div className="flex shrink-0 gap-6">
                  <Link href={`/lostlight?design=1&hero=${id}`} className="ll-link">
                    See it on the page
                    <ArrowUpRight aria-hidden className="h-4 w-4" />
                  </Link>
                  <Link href={`/lostlight/heroes/${id}${query}`} className="ll-link">
                    Full screen
                    <ArrowUpRight aria-hidden className="h-4 w-4" />
                  </Link>
                </div>
              </div>
              <div className="mt-6 grid grid-cols-1 items-start gap-5 tablet:grid-cols-[minmax(0,1fr)_minmax(0,0.2565fr)]">
                <ScaledFrame
                  src={`/lostlight/heroes/${id}${query}`}
                  title={`${hero.name}, on a desktop`}
                  width={1440}
                  height={900}
                />
                <ScaledFrame
                  src={`/lostlight/heroes/${id}${query}`}
                  title={`${hero.name}, on a phone`}
                  width={390}
                  height={950}
                />
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
