import type { ReactNode } from 'react';
import { BadgeCheck } from 'lucide-react';
import { formatDate, formatUsd, statusLabel } from '@/components/RfpLanding/liveRfp';
import { DOCUMENT_NAME, DOCUMENT_PLURAL } from '../data/content';
import { RAISE, TAX_LINE, type Raise, type RfpView } from '../data/rfp';
import { Track } from './Track';
import { HeroPeople } from '@/components/RfpLanding/RfpProposals';

/**
 * The box's top for a call one funder pays for: what has been raised. The
 * funder itself is named above the headline (`BackedBy`).
 */
function Funded({ rfp }: { rfp: RfpView }) {
  return (
    <p className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
      <span className="gx-display text-[40px] lining-nums leading-none tabular-nums tablet:text-[44px]">
        {formatUsd(rfp.totalUsd)}
      </span>
      <span className="text-[15px] text-[var(--gx-soft)]">
        raised{rfp.status !== 'OPEN' && ` · ${statusLabel(rfp)}`}
      </span>
    </p>
  );
}

/**
 * The box's top for a raise: what the pool has raised toward the goal and
 * its date, and the two-part track with its phases.
 */
function Raising({ rfp, raise }: { rfp: RfpView; raise: Raise }) {
  return (
    <>
      <p className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <span className="gx-display text-[40px] lining-nums leading-none tabular-nums tablet:text-[44px]">
          {formatUsd(rfp.raisedUsd)}
        </span>
        <span className="text-[14.5px] text-[var(--gx-soft)]">
          raised toward {formatUsd(raise.goalUsd)}
          {raise.goalBy && ` by ${formatDate(raise.goalBy)}`}
        </span>
      </p>
      <Track rfp={rfp} raise={raise} phases className="mt-4" />
    </>
  );
}

/**
 * The box under the hero's paragraph: what has been raised (`Funded`, or
 * `Raising` on a page that raises toward a goal), who is in so far on one
 * line (the backers, and the proposals, which open their tab), the hero's
 * buttons (`children`) and the tax line as a footer. Every figure is the live
 * RFP's. Before the RFP is loaded it only says the call opens soon.
 */
export function HeroCard({ rfp, children }: { rfp: RfpView; children: ReactNode }) {
  const loaded = rfp.grantId != null;
  return (
    <div
      className="gx-rise mt-7 w-full max-w-[520px] overflow-hidden rounded-[20px] border border-[color:var(--gx-line-2)] bg-[rgb(var(--gx-ground-rgb)/0.74)] text-left shadow-[0_24px_60px_-36px_rgb(0_0_0/0.5)] backdrop-blur-md tablet:mt-9"
      style={{ '--i': 2 } as React.CSSProperties}
    >
      <div className="p-5 tablet:p-6">
        {!loaded ? (
          <p className="gx-display text-[34px] leading-none">{statusLabel(rfp)}</p>
        ) : RAISE ? (
          <Raising rfp={rfp} raise={RAISE} />
        ) : (
          <Funded rfp={rfp} />
        )}
        {loaded && (
          <HeroPeople
            rfp={rfp}
            noun={{ one: DOCUMENT_NAME, many: DOCUMENT_PLURAL }}
            theme="gx"
            ringClass="ring-[var(--gx-ground)]"
          />
        )}
        {children}
      </div>
      {TAX_LINE && (
        <p className="flex items-center gap-2 border-t border-[color:var(--gx-line)] bg-[rgb(var(--gx-mark-rgb)/0.08)] px-5 py-3 text-[12.5px] leading-snug text-[var(--gx-soft)] tablet:px-6">
          <BadgeCheck
            aria-hidden
            className="h-4 w-4 shrink-0 text-[var(--gx-mark)]"
            strokeWidth={2}
          />
          {TAX_LINE}
        </p>
      )}
    </div>
  );
}
