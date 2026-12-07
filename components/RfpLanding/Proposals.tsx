'use client';

import { useEffect, type CSSProperties } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { FundraiseProvider, useFundraises } from '@/contexts/FundraiseContext';
import { getActivityWork } from '@/components/Activity/lib/activityWork.utils';
import { cn } from '@/utils/styles';
import { formatUsdShort } from './liveRfp';
import { PROPOSALS_ANCHOR } from './ProposalCount';

export interface Noun {
  one: string;
  many: string;
}

/** The colour names the section uses, each mapped to one of the page's own CSS values. */
export type ProposalsTheme = Record<
  'text' | 'text-rgb' | 'soft' | 'mute' | 'line' | 'line-2' | 'accent' | 'ground-2',
  string
>;

/**
 * The theme of a page built with the `rfp-landing-page` skill, whose colours
 * are all named `--<prefix>-text`, `--<prefix>-soft`, and so on.
 */
function skillTheme(prefix: string): ProposalsTheme {
  const v = (name: string) => `var(--${prefix}-${name})`;
  return {
    text: v('text'),
    'text-rgb': v('text-rgb'),
    soft: v('soft'),
    mute: v('mute'),
    line: v('line'),
    'line-2': v('line-2'),
    accent: v('accent'),
    'ground-2': v('ground-2'),
  };
}

const plural = (n: number, noun: Noun) => `${n} ${n === 1 ? noun.one : noun.many}`;

/** How many proposals show before "See all" hands over to the RFP's own page. */
const SHOWN = 4;

/**
 * The RFP's proposals on its landing page, as their own section right under
 * the hero (the hero box's count links here): the count as the headline, the
 * newest four as cards, and "See all" to the RFP's page when there are more.
 * It loads the grant's `funding_feed`, as the RFP page's Proposals tab does,
 * and shows nothing while the call has no proposals.
 *
 * `prefix` is the page's CSS variable prefix (`ll`, `eb`, ...), for a page
 * built with the skill; a page named otherwise passes `theme` and
 * `displayClass` instead.
 */
export function RfpProposals({
  grantId,
  rfpHref,
  noun,
  prefix,
  theme,
  displayClass,
}: {
  grantId: number;
  rfpHref: string | null;
  noun: Noun;
  prefix?: string;
  theme?: ProposalsTheme;
  /** The class of the page's display face; `<prefix>-display` by default. */
  displayClass?: string;
}) {
  const colours = theme ?? skillTheme(prefix ?? '');
  const style = Object.fromEntries(
    Object.entries(colours).map(([name, value]) => [`--rp-${name}`, value])
  ) as CSSProperties;
  return (
    <FundraiseProvider grantId={grantId}>
      <Section
        rfpHref={rfpHref}
        noun={noun}
        style={style}
        displayClass={displayClass ?? `${prefix}-display`}
      />
    </FundraiseProvider>
  );
}

interface Row {
  id: string | number;
  href: string;
  title: string;
  imageUrl: string | null;
  author: { name: string; imageUrl: string | null } | null;
  authorCount: number;
  raisedUsd: number | null;
  goalUsd: number | null;
}

function Section({
  rfpHref,
  noun,
  style,
  displayClass,
}: {
  rfpHref: string | null;
  noun: Noun;
  style: CSSProperties;
  displayClass: string;
}) {
  const { entries, isLoading, proposalCount, activate } = useFundraises();
  useEffect(() => {
    activate();
  }, [activate]);

  if (!isLoading && proposalCount === 0) return null;

  const rows = entries.flatMap((entry): Row[] => {
    const work = getActivityWork(entry);
    if (!work) return [];
    const f = work.fundraise;
    const authors = (work.authors ?? []).filter((a) => a.fullName);
    return [
      {
        id: entry.id,
        href: work.href,
        title: work.title,
        imageUrl: work.imageUrl ?? null,
        author: authors[0]
          ? { name: authors[0].fullName, imageUrl: authors[0].profileImage || null }
          : null,
        authorCount: authors.length,
        raisedUsd: f && f.amountRaised.usd > 0 ? f.amountRaised.usd : null,
        goalUsd: f && f.goalAmount.usd > 0 ? f.goalAmount.usd : null,
      },
    ];
  });

  return (
    <section
      id={PROPOSALS_ANCHOR}
      aria-labelledby="proposals-title"
      style={style}
      className="scroll-mt-10 py-14 tablet:py-20"
    >
      <div className="mx-auto w-full max-w-[1200px] px-5 tablet:px-10 content-lg:px-12">
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
          <h2
            id="proposals-title"
            className={cn(
              displayClass,
              'text-[clamp(32px,4vw,52px)] leading-[1.02] text-[var(--rp-text)]'
            )}
          >
            {isLoading ? (
              noun.many.charAt(0).toUpperCase() + noun.many.slice(1)
            ) : (
              <>
                {plural(proposalCount, noun)} <em>so far</em>
              </>
            )}
          </h2>
          {rfpHref && !isLoading && proposalCount > SHOWN && (
            <Link
              href={rfpHref}
              className="group inline-flex items-center gap-1.5 text-[14.5px] font-medium text-[var(--rp-text)] underline decoration-[color:var(--rp-line-2)] underline-offset-4 hover:decoration-current"
            >
              See all {plural(proposalCount, noun)}
              <ArrowRight
                aria-hidden
                className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
              />
            </Link>
          )}
        </div>
        <ul className="mt-8 grid grid-cols-1 gap-3 tablet:grid-cols-2 tablet:gap-4">
          {isLoading
            ? [0, 1].map((i) => (
                <li
                  key={i}
                  aria-hidden
                  className="h-[102px] animate-pulse rounded-[16px] bg-[rgb(var(--rp-text-rgb)/0.06)]"
                />
              ))
            : rows.slice(0, SHOWN).map((row) => <Card key={row.id} row={row} />)}
        </ul>
      </div>
    </section>
  );
}

/** One proposal: cover, title, who wrote it and, for a raise, how far it has come. */
function Card({ row }: { row: Row }) {
  const share =
    row.raisedUsd != null && row.goalUsd ? Math.min(1, row.raisedUsd / row.goalUsd) : null;
  return (
    <li>
      <Link
        href={row.href}
        className="group flex h-full items-center gap-4 rounded-[16px] border border-[color:var(--rp-line)] bg-[var(--rp-ground-2)] p-3 pr-5 transition-colors hover:border-[color:var(--rp-line-2)]"
      >
        {row.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- a cover from the API's storage
          <img
            src={row.imageUrl}
            alt=""
            className="h-[76px] w-[76px] shrink-0 rounded-[10px] object-cover"
          />
        ) : (
          <span
            aria-hidden
            className="h-[76px] w-[76px] shrink-0 rounded-[10px] bg-[linear-gradient(135deg,rgb(var(--rp-text-rgb)/0.14),rgb(var(--rp-text-rgb)/0.04))]"
          />
        )}
        <div className="min-w-0 flex-1">
          <p className="line-clamp-2 text-[16px] font-medium leading-snug text-[var(--rp-text)] group-hover:underline group-hover:decoration-[color:var(--rp-line-2)] group-hover:underline-offset-4">
            {row.title}
          </p>
          {row.author && (
            <p className="mt-1.5 flex min-w-0 items-center gap-1.5 text-[13px] text-[var(--rp-mute)]">
              {row.author.imageUrl && (
                // eslint-disable-next-line @next/next/no-img-element -- an avatar from the API's storage
                <img
                  src={row.author.imageUrl}
                  alt=""
                  className="h-4 w-4 shrink-0 rounded-full object-cover"
                />
              )}
              <span className="truncate">
                {row.author.name}
                {row.authorCount > 1 && ` +${row.authorCount - 1}`}
              </span>
            </p>
          )}
          {row.raisedUsd != null && (
            <div className="mt-2 flex items-center gap-2.5 text-[12.5px] tabular-nums text-[var(--rp-soft)]">
              {share != null && (
                <span
                  aria-hidden
                  className="h-1 w-20 overflow-hidden rounded-full bg-[rgb(var(--rp-text-rgb)/0.1)]"
                >
                  <span
                    className="block h-full rounded-full bg-[var(--rp-accent)]"
                    style={{ width: `${Math.max(share * 100, 3)}%` }}
                  />
                </span>
              )}
              {formatUsdShort(row.raisedUsd)}
              {row.goalUsd ? ` of ${formatUsdShort(row.goalUsd)}` : ' raised'}
            </div>
          )}
        </div>
      </Link>
    </li>
  );
}
