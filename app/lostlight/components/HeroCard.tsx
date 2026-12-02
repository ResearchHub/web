import type { ReactNode } from 'react';
import Link from 'next/link';
import { BadgeCheck } from 'lucide-react';
import { formatDate, formatUsd, statusLabel } from '@/components/RfpLanding/liveRfp';
import { DOCUMENT_NAME, DOCUMENT_PLURAL } from '../data/content';
import { RAISE, TAX_LINE, type Raise, type RfpView } from '../data/rfp';
import { Faces } from './Faces';
import { Track } from './Track';

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** "13 backers · 2 proposals", with only the counts that are not zero. */
function counts(rfp: RfpView): string {
  return [
    rfp.backerCount > 0 && count(rfp.backerCount, 'backer', 'backers'),
    rfp.proposalCount > 0 && count(rfp.proposalCount, DOCUMENT_NAME, DOCUMENT_PLURAL),
  ]
    .filter(Boolean)
    .join(' · ');
}

/** The box's top for a call one funder pays for: the amount, and who put it up. */
function Funded({ rfp }: { rfp: RfpView }) {
  const tally = counts(rfp);
  return (
    <>
      <p className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
        <span className="ll-display text-[40px] lining-nums leading-none tabular-nums tablet:text-[44px]">
          {formatUsd(rfp.totalUsd)}
        </span>
        <span className="text-[15px] text-[var(--ll-soft)]">
          raised{rfp.status !== 'OPEN' && ` · ${statusLabel(rfp)}`}
        </span>
      </p>
      {rfp.funder && (
        <div className="mt-4 flex items-center gap-3 text-[14.5px] leading-snug text-[var(--ll-soft)]">
          {rfp.funder.logoUrl && (
            // eslint-disable-next-line @next/next/no-img-element -- a small logo from the API's storage
            <img
              src={rfp.funder.logoUrl}
              alt=""
              width={44}
              height={44}
              className="h-11 w-11 shrink-0 rounded-full bg-[var(--ll-ground-2)] object-cover ring-1 ring-[rgb(var(--ll-text-rgb)/0.28)]"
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
            {tally && (
              <span className="block tabular-nums text-[13.5px] text-[var(--ll-mute)]">
                {tally}
              </span>
            )}
          </p>
        </div>
      )}
    </>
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
 * The box under the hero's paragraph: what has been raised and who is behind
 * it (`Funded`, or `Raising` on a page that raises toward a goal), the
 * hero's two buttons (`children`) and the tax line as a footer. Every figure
 * is the live RFP's. Before the RFP is loaded it only says the call opens
 * soon.
 */
export function HeroCard({ rfp, children }: { rfp: RfpView; children: ReactNode }) {
  const loaded = rfp.grantId != null;
  return (
    <div
      className="ll-rise mt-7 w-full max-w-[520px] overflow-hidden rounded-[20px] border border-[color:var(--ll-line-2)] bg-[rgb(var(--ll-ground-rgb)/0.74)] text-left shadow-[0_24px_60px_-36px_rgb(0_0_0/0.5)] backdrop-blur-md tablet:mt-9"
      style={{ '--i': 2 } as React.CSSProperties}
    >
      <div className="p-5 tablet:p-6">
        {!loaded ? (
          <p className="ll-display text-[34px] leading-none">{statusLabel(rfp)}</p>
        ) : RAISE ? (
          <Raising rfp={rfp} raise={RAISE} />
        ) : (
          <Funded rfp={rfp} />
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
