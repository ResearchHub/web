import type { ReactNode } from 'react';
import { BadgeCheck } from 'lucide-react';
import { joinCounts, ProposalCount } from '@/components/RfpLanding/ProposalCount';
import { formatDate, formatUsd, statusLabel } from '@/components/RfpLanding/liveRfp';
import { DOCUMENT_NAME, DOCUMENT_PLURAL } from '../data/content';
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

/**
 * The box's top for a call one funder pays for: what has been raised, then
 * the backers' faces with the counts. The funder itself is named above the
 * headline (`BackedBy`).
 */
function Funded({ rfp }: { rfp: RfpView }) {
  const tally = counts(rfp);
  return (
    <>
      <p className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
        <span className="bp-display text-[40px] lining-nums leading-none tabular-nums tablet:text-[44px]">
          {formatUsd(rfp.totalUsd)}
        </span>
        <span className="text-[15px] text-[var(--bp-soft)]">
          raised{rfp.status !== 'OPEN' && ` · ${statusLabel(rfp)}`}
        </span>
      </p>
      {(rfp.backers.length > 0 || tally) && (
        <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 text-[14px] tabular-nums text-[var(--bp-soft)]">
          {rfp.backers.length > 0 && <Faces rfp={rfp} size={30} max={6} />}
          {tally && <span>{tally}</span>}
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
        <span className="bp-display text-[40px] lining-nums leading-none tabular-nums tablet:text-[44px]">
          {formatUsd(rfp.raisedUsd)}
        </span>
        <span className="text-[14.5px] text-[var(--bp-soft)]">
          raised toward {formatUsd(raise.goalUsd)}
          {raise.goalBy && ` by ${formatDate(raise.goalBy)}`}
        </span>
      </p>
      <Track rfp={rfp} raise={raise} phases className="mt-4" />
      <div className="mt-4 flex flex-wrap items-center gap-x-2.5 gap-y-2 text-[13.5px] tabular-nums text-[var(--bp-soft)]">
        <Faces rfp={rfp} size={24} max={8} />
        <span>{counts(rfp) || 'Be the first backer'}</span>
      </div>
    </>
  );
}

/**
 * The box under the hero's paragraph: what has been raised and who has
 * backed it (`Funded`, or `Raising` on a page that raises toward a goal), the
 * hero's two buttons (`children`) and the tax line as a footer. Every figure
 * is the live RFP's. Before the RFP is loaded it only says the call opens
 * soon.
 */
export function HeroCard({ rfp, children }: { rfp: RfpView; children: ReactNode }) {
  const loaded = rfp.grantId != null;
  return (
    <div
      className="bp-rise mt-7 w-full max-w-[520px] overflow-hidden rounded-[20px] border border-[color:var(--bp-line-2)] bg-[rgb(var(--bp-ground-rgb)/0.74)] text-left shadow-[0_24px_60px_-36px_rgb(0_0_0/0.5)] backdrop-blur-md tablet:mt-9"
      style={{ '--i': 2 } as React.CSSProperties}
    >
      <div className="p-5 tablet:p-6">
        {!loaded ? (
          <p className="bp-display text-[34px] leading-none">{statusLabel(rfp)}</p>
        ) : RAISE ? (
          <Raising rfp={rfp} raise={RAISE} />
        ) : (
          <Funded rfp={rfp} />
        )}
        {children}
      </div>
      {TAX_LINE && (
        <p className="flex items-center gap-2 border-t border-[color:var(--bp-line)] bg-[rgb(var(--bp-mark-rgb)/0.08)] px-5 py-3 text-[12.5px] leading-snug text-[var(--bp-soft)] tablet:px-6">
          <BadgeCheck
            aria-hidden
            className="h-4 w-4 shrink-0 text-[var(--bp-mark)]"
            strokeWidth={2}
          />
          {TAX_LINE}
        </p>
      )}
    </div>
  );
}
