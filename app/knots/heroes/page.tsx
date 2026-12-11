import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import { DEFAULT_HERO, HEROES, HERO_IDS } from '../art/heroes';
import { ScaledFrame } from '../components/ScaledFrame';

export const metadata: Metadata = {
  title: 'Knots: hero options',
  robots: { index: false, follow: false },
};

/**
 * Design review: the hero's candidate figures, side by side, each running
 * live at a desktop and a phone size. `?knots-motion=reduce` shows every one
 * as its still, and `?knots-hero-t=<seconds>` holds each at that moment.
 */
export default async function KnotsHeroesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const pass = new URLSearchParams();
  for (const key of ['knots-motion', 'knots-hero-t', 'knots-gl']) {
    const value = params[key];
    if (typeof value === 'string') pass.set(key, value);
  }
  const query = pass.size > 0 ? `?${pass}` : '';

  return (
    <div className="mx-auto w-full max-w-[1500px] px-5 pb-28 pt-10 tablet:px-10">
      <Link
        href="/knots"
        className="inline-flex items-center gap-2 text-[14px] text-[var(--k-soft)] hover:text-[var(--k-text)]"
      >
        <ArrowLeft aria-hidden className="h-4 w-4" />
        The page
      </Link>
      <h1 className="k-serif mt-6 text-[clamp(40px,5vw,72px)] leading-none">
        Hero <em>options</em>
      </h1>
      <p className="k-prose mt-5 max-w-[42em]">
        Five figures for the top of the page, each running live at desktop and phone size. Move over
        them: all but D respond. Everything under the hero stays the same whichever is chosen.
      </p>

      <ol className="mt-14 space-y-20">
        {HERO_IDS.map((id) => {
          const hero = HEROES[id];
          return (
            <li key={id} id={id} className="scroll-mt-8">
              <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4 border-t border-[color:var(--k-line-2)] pt-5">
                <div className="max-w-[46em]">
                  <p className="k-mono text-[var(--k-amber)]">
                    Option {hero.letter}
                    {id === DEFAULT_HERO && (
                      <span className="text-[var(--k-mute)]"> · on the page now</span>
                    )}
                  </p>
                  <h2 className="k-serif mt-2 text-[36px] leading-none tablet:text-[44px]">
                    {hero.name}
                  </h2>
                  <p className="mt-3 text-[16px] leading-[1.5] text-[var(--k-text)]">{hero.idea}</p>
                  <p className="mt-1.5 text-[14.5px] leading-[1.5] text-[var(--k-mute)]">
                    {hero.note}
                  </p>
                </div>
                <div className="flex shrink-0 gap-6">
                  <Link href={`/knots?design=1&hero=${id}`} className="k-link">
                    See it on the page
                    <ArrowUpRight aria-hidden className="h-4 w-4" />
                  </Link>
                  <Link href={`/knots/heroes/${id}${query}`} className="k-link">
                    Full screen
                    <ArrowUpRight aria-hidden className="h-4 w-4" />
                  </Link>
                </div>
              </div>
              <div className="mt-6 grid grid-cols-1 items-start gap-5 tablet:grid-cols-[minmax(0,1fr)_minmax(0,0.2565fr)]">
                <ScaledFrame
                  src={`/knots/heroes/${id}${query}`}
                  title={`Option ${hero.letter}, ${hero.name}, on a desktop`}
                  width={1440}
                  height={900}
                />
                <ScaledFrame
                  src={`/knots/heroes/${id}${query}`}
                  title={`Option ${hero.letter}, ${hero.name}, on a phone`}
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
