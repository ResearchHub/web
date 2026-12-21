import type { ReactNode } from 'react';
import Link from 'next/link';
import { BadgeCheck } from 'lucide-react';
import { formatDate, formatUsd, statusLabel } from '@/components/RfpLanding/liveRfp';
import { DOCUMENT_NAME, DOCUMENT_PLURAL } from '../data/content';
import { RAISE, TAX_LINE, type Raise, type RfpView } from '../data/rfp';
import { Track } from './Track';
import { HeroPeople } from '@/components/RfpLanding/RfpProposals';

/**
 * The box's top for a call one funder pays for: the funding, then who put it
 * up. Nothing here asks for money: what the community adds counts toward the
 * total and is named under the funder once there is any.
 */
function Funded({ rfp }: { rfp: RfpView }) {
  return (
    <>
      <p className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
        <span className="mg-display text-[40px] lining-nums leading-none tabular-nums tablet:text-[44px]">
          {formatUsd(rfp.totalUsd)}
        </span>
        <span className="text-[15px] text-[var(--mg-soft)]">
          in funding{rfp.status !== 'OPEN' && ` · ${statusLabel(rfp)}`}
        </span>
      </p>
      {rfp.funder && (
        <div className="mt-4 flex items-center gap-3 border-t border-[color:var(--mg-line)] pt-4 text-[14px] leading-snug text-[var(--mg-soft)]">
          {rfp.funder.logoUrl && (
            // eslint-disable-next-line @next/next/no-img-element -- a small logo from the API's storage
            <img
              src={rfp.funder.logoUrl}
              alt=""
              width={36}
              height={36}
              className="h-9 w-9 shrink-0 rounded-full bg-[var(--mg-ground-2)] object-cover ring-1 ring-[rgb(var(--mg-text-rgb)/0.28)]"
            />
          )}
          <p>
            Funded by{' '}
            {rfp.funder.profileHref ? (
              <Link
                href={rfp.funder.profileHref}
                className="font-semibold text-[var(--mg-text)] underline decoration-[color:var(--mg-line-2)] underline-offset-4 transition-colors hover:decoration-current"
              >
                {rfp.funder.name}
              </Link>
            ) : (
              <span className="font-semibold text-[var(--mg-text)]">{rfp.funder.name}</span>
            )}
            {rfp.raisedUsd > 0 && (
              <span className="block text-[13px] tabular-nums text-[var(--mg-mute)]">
                with {formatUsd(rfp.raisedUsd)} from the community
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
 * its date, and the two-part track with its phases.
 */
function Raising({ rfp, raise }: { rfp: RfpView; raise: Raise }) {
  return (
    <>
      <p className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <span className="mg-display text-[40px] lining-nums leading-none tabular-nums tablet:text-[44px]">
          {formatUsd(rfp.raisedUsd)}
        </span>
        <span className="text-[14.5px] text-[var(--mg-soft)]">
          raised toward {formatUsd(raise.goalUsd)} by {formatDate(raise.goalBy)}
        </span>
      </p>
      <Track rfp={rfp} raise={raise} labels className="mt-4" />
    </>
  );
}

/**
 * The box under the hero's paragraph: the funding and who put it up
 * (`Funded`, or `Raising` on a page that raises toward a goal), who is in so
 * far on one line (the backers, and the letters, which open their tab), the
 * hero's buttons (`children`) and the tax line as a footer. Every figure
 * is the live RFP's. Before the RFP is loaded it only says the call opens
 * soon.
 */
export function HeroCard({ rfp, children }: { rfp: RfpView; children: ReactNode }) {
  const loaded = rfp.grantId != null;
  return (
    <div
      className="mg-rise mt-7 w-full max-w-[520px] overflow-hidden rounded-[20px] border border-[color:var(--mg-line-2)] bg-[rgb(var(--mg-ground-rgb)/0.74)] text-left shadow-[0_24px_60px_-36px_rgb(0_0_0/0.5)] backdrop-blur-md tablet:mt-9"
      style={{ '--i': 2 } as React.CSSProperties}
    >
      <div className="p-5 tablet:p-6">
        {!loaded ? (
          <p className="mg-display text-[34px] leading-none">{statusLabel(rfp)}</p>
        ) : RAISE ? (
          <Raising rfp={rfp} raise={RAISE} />
        ) : (
          <Funded rfp={rfp} />
        )}
        {loaded && (
          <HeroPeople
            rfp={rfp}
            noun={{ one: DOCUMENT_NAME, many: DOCUMENT_PLURAL }}
            theme="mg"
            noBackers="Open to community funding"
            ringClass="ring-[var(--mg-ground)]"
          />
        )}
        {children}
      </div>
      {TAX_LINE && (
        <p className="flex items-center gap-2 border-t border-[color:var(--mg-line)] bg-[rgb(var(--mg-accent-rgb)/0.07)] px-5 py-3 text-[12.5px] leading-snug text-[var(--mg-soft)] tablet:px-6">
          <BadgeCheck
            aria-hidden
            className="h-4 w-4 shrink-0 text-[var(--mg-accent)]"
            strokeWidth={2}
          />
          {TAX_LINE}
        </p>
      )}
    </div>
  );
}
