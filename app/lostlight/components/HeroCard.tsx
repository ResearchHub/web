import type { ReactNode } from 'react';
import Link from 'next/link';
import { BadgeCheck } from 'lucide-react';
import { joinCounts, ProposalCount } from '@/components/RfpLanding/ProposalCount';
import { formatDate, formatUsd, statusLabel } from '@/components/RfpLanding/liveRfp';
import { cn } from '@/utils/styles';
import {
  DOCUMENT_NAME,
  DOCUMENT_PLURAL,
  ENTRY_DEADLINE,
  PRIZES,
  PRIZE_TOTAL_USD,
} from '../data/content';
import { RAISE, TAX_LINE, type Raise, type RfpView } from '../data/rfp';
import { Faces } from './Faces';
import { Track } from './Track';

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/**
 * "13 backers · 2 proposals", with only the counts that are not zero. The
 * proposals link down to their section under the hero.
 */
function counts(rfp: RfpView): ReactNode {
  return joinCounts([
    rfp.backerCount > 0 && count(rfp.backerCount, 'backer', 'backers'),
    rfp.proposalCount > 0 && (
      <ProposalCount count={rfp.proposalCount} one={DOCUMENT_NAME} many={DOCUMENT_PLURAL} />
    ),
  ]);
}

/** Whole days from now to the end of `iso` (UTC); negative once it has passed. */
function daysUntil(iso: string): number {
  return Math.ceil((Date.parse(`${iso}T23:59:59Z`) - Date.now()) / 86_400_000);
}

/** The medal colour of each place: amber for first, then two quieter metals. */
const MEDAL = {
  1: 'bg-[var(--ll-accent)]',
  2: 'bg-[#c9d2da]',
  3: 'bg-[#c98a5e]',
} as const;

/**
 * The prizes, kept to two lines: the total, with the days left to submit
 * beside it, and the three places in one row under it. They are the call's
 * terms, so they show before the RFP loads.
 */
function Prizes() {
  const days = daysUntil(ENTRY_DEADLINE);
  return (
    <>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <p className="flex items-baseline gap-x-2.5">
          <span className="ll-display text-[40px] lining-nums leading-none tabular-nums tablet:text-[44px]">
            {formatUsd(PRIZE_TOTAL_USD)}
          </span>
          <span className="text-[15px] text-[var(--ll-soft)]">in prizes</span>
        </p>
        <p className="text-[13px] tabular-nums text-[var(--ll-soft)]">
          {days < 0 ? (
            'Submissions closed'
          ) : (
            <>
              <span className="font-semibold text-[var(--ll-accent)]">
                {days === 0 ? 'Last day' : `${days} ${days === 1 ? 'day' : 'days'} left`}
              </span>{' '}
              <span className="text-[var(--ll-mute)]">· to {formatDate(ENTRY_DEADLINE)}</span>
            </>
          )}
        </p>
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[13.5px] tabular-nums text-[var(--ll-soft)]">
        {PRIZES.map((prize) => (
          <li key={prize.place} className="flex items-center gap-1.5">
            <span
              aria-hidden
              className={cn(
                'flex h-[18px] w-[18px] items-center justify-center rounded-full text-[10.5px] font-semibold text-[#1a1007]',
                MEDAL[prize.place]
              )}
            >
              {prize.place}
            </span>
            <span className="sr-only">{prize.name}:</span>
            <span className="font-semibold text-[var(--ll-text)]">{formatUsd(prize.usd)}</span>
          </li>
        ))}
      </ul>
    </>
  );
}

/** Who put the money up, what has been raised, and how many have joined. */
function Funded({ rfp }: { rfp: RfpView }) {
  if (!rfp.funder) return null;
  const tally = joinCounts([`${formatUsd(rfp.totalUsd)} raised`, counts(rfp)]);
  return (
    <div className="mt-4 flex items-center gap-3 border-t border-[color:var(--ll-line)] pt-4 text-[14px] leading-snug text-[var(--ll-soft)]">
      {rfp.funder.logoUrl && (
        // eslint-disable-next-line @next/next/no-img-element -- a small logo from the API's storage
        <img
          src={rfp.funder.logoUrl}
          alt=""
          width={36}
          height={36}
          className="h-9 w-9 shrink-0 rounded-full bg-[var(--ll-ground-2)] object-cover ring-1 ring-[rgb(var(--ll-text-rgb)/0.28)]"
        />
      )}
      <p>
        Funded by{' '}
        {rfp.funder.profileHref ? (
          <Link
            href={rfp.funder.profileHref}
            className="font-semibold text-[var(--ll-text)] underline decoration-[color:var(--ll-line-2)] underline-offset-4 transition-colors hover:decoration-current"
          >
            {rfp.funder.name}
          </Link>
        ) : (
          <span className="font-semibold text-[var(--ll-text)]">{rfp.funder.name}</span>
        )}
        <span className="block tabular-nums text-[13px] text-[var(--ll-mute)]">{tally}</span>
      </p>
    </div>
  );
}

/**
 * The box's top for a raise: what the pool has raised toward the goal and
 * its date, the two-part track with its phases, and the backers' faces with
 * the counts.
 */
function Raising({ rfp, raise }: { rfp: RfpView; raise: Raise }) {
  return (
    <>
      <p className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <span className="ll-display text-[40px] lining-nums leading-none tabular-nums tablet:text-[44px]">
          {formatUsd(rfp.raisedUsd)}
        </span>
        <span className="text-[14.5px] text-[var(--ll-soft)]">
          raised toward {formatUsd(raise.goalUsd)} by {formatDate(raise.goalBy)}
        </span>
      </p>
      <Track rfp={rfp} raise={raise} labels className="mt-4" />
      <div className="mt-4 flex flex-wrap items-center gap-x-2.5 gap-y-2 text-[13.5px] tabular-nums text-[var(--ll-soft)]">
        <Faces rfp={rfp} size={24} max={8} />
        <span>{counts(rfp) || 'Be the first backer'}</span>
      </div>
    </>
  );
}

/**
 * The box under the hero's paragraph: the prizes and the days left to
 * submit (or, on a page that raises toward a goal, the raise), who funds the
 * call and what has been raised, the hero's two buttons (`children`) and
 * the tax line as a footer. The prizes and the deadline are the call's
 * terms; every other figure is the live RFP's. Before the RFP is loaded it
 * shows the prizes and says the call opens soon.
 */
export function HeroCard({ rfp, children }: { rfp: RfpView; children: ReactNode }) {
  const loaded = rfp.grantId != null;
  return (
    <div
      className="ll-rise mt-7 w-full max-w-[520px] overflow-hidden rounded-[20px] border border-[color:var(--ll-line-2)] bg-[rgb(var(--ll-ground-rgb)/0.74)] text-left shadow-[0_24px_60px_-36px_rgb(0_0_0/0.5)] backdrop-blur-md tablet:mt-9"
      style={{ '--i': 2 } as React.CSSProperties}
    >
      <div className="p-5 tablet:p-6">
        {RAISE && loaded ? <Raising rfp={rfp} raise={RAISE} /> : <Prizes />}
        {!loaded ? (
          <p className="mt-4 border-t border-[color:var(--ll-line)] pt-4 text-[14px] text-[var(--ll-soft)]">
            {statusLabel(rfp)}
          </p>
        ) : (
          !RAISE && <Funded rfp={rfp} />
        )}
        {children}
      </div>
      {TAX_LINE && (
        <p className="flex items-center gap-2 border-t border-[color:var(--ll-line)] bg-[rgb(var(--ll-mark-rgb)/0.08)] px-5 py-3 text-[12.5px] leading-snug text-[var(--ll-soft)] tablet:px-6">
          <BadgeCheck
            aria-hidden
            className="h-4 w-4 shrink-0 text-[var(--ll-mark)]"
            strokeWidth={2}
          />
          {TAX_LINE}
        </p>
      )}
    </div>
  );
}
