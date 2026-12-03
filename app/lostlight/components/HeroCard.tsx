import type { ReactNode } from 'react';
import Link from 'next/link';
import { BadgeCheck, CalendarClock } from 'lucide-react';
import { formatDate, formatUsd, statusLabel } from '@/components/RfpLanding/liveRfp';
import { cn } from '@/utils/styles';
import { DOCUMENT_NAME, DOCUMENT_PLURAL, ENTRY_DEADLINE, PRIZES } from '../data/content';
import { RAISE, TAX_LINE, type Raise, type RfpView } from '../data/rfp';
import { Faces } from './Faces';
import { Track } from './Track';

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** "13 backers · 2 pre-registrations", with only the counts that are not zero. */
function counts(rfp: RfpView): string {
  return [
    rfp.backerCount > 0 && count(rfp.backerCount, 'backer', 'backers'),
    rfp.proposalCount > 0 && count(rfp.proposalCount, DOCUMENT_NAME, DOCUMENT_PLURAL),
  ]
    .filter(Boolean)
    .join(' · ');
}

/** Whole days from now to the end of `iso` (UTC); negative once it has passed. */
function daysUntil(iso: string): number {
  return Math.ceil((Date.parse(`${iso}T23:59:59Z`) - Date.now()) / 86_400_000);
}

const METAL = {
  1: 'bg-[var(--ll-accent)] text-[var(--ll-on-accent)] shadow-[0_3px_0_var(--ll-accent-deep)]',
  2: 'bg-[#e4e0f5] text-[var(--ll-on-accent)] shadow-[0_3px_0_#a9a1cf]',
  3: 'bg-[#f0a070] text-[var(--ll-on-accent)] shadow-[0_3px_0_#c46f43]',
} as const;

/**
 * The three prizes, side by side: a medal with its place, and what it pays
 * (named in full from tablet up; a phone has room for the medal alone). They
 * are the call's terms (`PRIZES`), so they show before the RFP loads.
 */
function Prizes() {
  return (
    <ul className="grid grid-cols-3 gap-2">
      {PRIZES.map((prize) => (
        <li
          key={prize.place}
          className={cn(
            'flex flex-col items-center rounded-[18px] px-2 py-2 text-center tablet:py-3',
            prize.place === 1
              ? 'bg-[rgb(var(--ll-accent-rgb)/0.16)] ring-1 ring-inset ring-[rgb(var(--ll-accent-rgb)/0.4)]'
              : 'bg-[rgb(var(--ll-text-rgb)/0.07)]'
          )}
        >
          <span
            aria-hidden
            className={cn(
              'll-display flex h-6 w-6 items-center justify-center rounded-full text-[13px] tablet:h-8 tablet:w-8 tablet:text-[16px]',
              METAL[prize.place]
            )}
          >
            {prize.place}
          </span>
          <span className="ll-display mt-1.5 text-[19px] leading-none tabular-nums tablet:mt-2.5 tablet:text-[24px]">
            {formatUsd(prize.usd)}
          </span>
          <span className="ll-label mt-1.5 hidden text-[11.5px] text-[var(--ll-mute)] tablet:block">
            {prize.name}
          </span>
        </li>
      ))}
    </ul>
  );
}

/**
 * The live pool and who is behind it: its size (the funder's prizes and
 * whatever the public has added), who put the prizes up, and the counts.
 */
function Funded({ rfp }: { rfp: RfpView }) {
  const tally = counts(rfp);
  if (!rfp.funder) return null;
  return (
    <div className="flex min-w-0 items-center gap-2.5 text-[13.5px] leading-snug text-[var(--ll-soft)]">
      {rfp.funder.logoUrl && (
        // eslint-disable-next-line @next/next/no-img-element -- a small logo from the API's storage
        <img
          src={rfp.funder.logoUrl}
          alt=""
          width={36}
          height={36}
          className="h-9 w-9 shrink-0 rounded-full bg-[var(--ll-ground-2)] object-cover ring-2 ring-[rgb(var(--ll-text-rgb)/0.3)]"
        />
      )}
      <p className="min-w-0">
        <span className="font-semibold tabular-nums text-[var(--ll-text)]">
          {formatUsd(rfp.totalUsd)}
        </span>{' '}
        prize fund, backed by{' '}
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
        {tally && <span className="block tabular-nums text-[var(--ll-mute)]">{tally}</span>}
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

/** "Enter by 15 January 2027 · 44 days left", or that entries have closed. */
function Deadline() {
  const days = daysUntil(ENTRY_DEADLINE);
  return (
    <p className="flex items-center gap-2 text-[13.5px] leading-snug text-[var(--ll-soft)]">
      <CalendarClock aria-hidden className="h-4 w-4 shrink-0 text-[var(--ll-mark)]" />
      <span>
        {days < 0 ? 'Entries closed' : 'Enter by'}{' '}
        <span className="font-semibold text-[var(--ll-text)]">{formatDate(ENTRY_DEADLINE)}</span>
        {days === 0 && <span className="text-[var(--ll-accent)]"> · last day</span>}
        {days > 0 && (
          <span className="tabular-nums text-[var(--ll-accent)]">
            {' '}
            · {count(days, 'day', 'days')} left
          </span>
        )}
      </span>
    </p>
  );
}

/**
 * The box under the hero's paragraph: the three prizes, the hero's two
 * buttons (`children`, straight under the prizes so a phone's first screen
 * reaches them), who put the money up and how many have joined (`Funded`,
 * or `Raising` on a page that raises toward a goal), the closing date, and
 * the tax line as a footer. The prizes and the date are the call's terms;
 * the funder and the counts are the live RFP's. Before the RFP is loaded it
 * shows the prizes and says the call opens soon.
 */
export function HeroCard({ rfp, children }: { rfp: RfpView; children: ReactNode }) {
  const loaded = rfp.grantId != null;
  return (
    <div
      className="ll-rise mt-5 w-full max-w-[540px] overflow-hidden rounded-[28px] bg-[rgb(var(--ll-ground-rgb)/0.78)] text-left shadow-[0_28px_70px_-36px_rgb(0_0_0/0.7)] ring-1 ring-inset ring-[color:var(--ll-line-2)] backdrop-blur-md tablet:mt-8"
      style={{ '--i': 3 } as React.CSSProperties}
    >
      <div className="p-4 tablet:p-5">
        {RAISE && loaded ? <Raising rfp={rfp} raise={RAISE} /> : <Prizes />}
        {children}
        <div className="mt-4 flex flex-col gap-2.5 px-1">
          {loaded ? (
            !RAISE && <Funded rfp={rfp} />
          ) : (
            <p className="ll-display text-[20px] leading-none">{statusLabel(rfp)}</p>
          )}
          {loaded && <Deadline />}
        </div>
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
