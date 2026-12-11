import type { ReactNode } from 'react';
import Link from 'next/link';
import { BadgeCheck } from 'lucide-react';
import { formatUsd, statusLabel } from '@/components/RfpLanding/liveRfp';
import { PROPOSALS_THEME, TAX_DEDUCTIBLE_LINE, type RfpView } from '../data/rfp';
import { ProposalsPreview } from '@/components/RfpLanding/RfpProposals';

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/**
 * The box under the hero's paragraph, as on /consciousness: what has been
 * raised for the call, who put it up (with their logo, linked to their
 * profile), how many others have added to it and how many letters are in,
 * the hero's buttons (`children`) and the tax line as a footer. Before the
 * RFP is loaded it only says the call opens soon.
 */
export function HeroCard({ rfp, children }: { rfp: RfpView; children: ReactNode }) {
  const loaded = rfp.grantId != null;
  const counts = [rfp.backerCount > 0 && plural(rfp.backerCount, 'backer', 'backers')].filter(
    Boolean
  );
  return (
    <div
      className="k-rise mt-7 w-full max-w-[520px] overflow-hidden rounded-[20px] border border-[color:var(--k-line-2)] bg-[rgb(var(--k-night-rgb)/0.74)] text-left shadow-[0_24px_60px_-36px_rgb(0_0_0/0.9)] backdrop-blur-md tablet:mt-9"
      style={{ '--i': 2 } as React.CSSProperties}
    >
      <div className="p-5 tablet:p-6">
        <p className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
          {loaded ? (
            <>
              <span className="k-serif text-[40px] lining-nums leading-none tabular-nums tablet:text-[44px]">
                {formatUsd(rfp.totalUsd)}
              </span>
              <span className="text-[15px] text-[var(--k-soft)]">
                raised{rfp.status !== 'OPEN' && ` · ${statusLabel(rfp)}`}
              </span>
            </>
          ) : (
            <span className="k-serif text-[34px] leading-none">{statusLabel(rfp)}</span>
          )}
        </p>

        {rfp.funder && (
          <p className="mt-4 flex items-center gap-3 text-[14.5px] leading-snug text-[var(--k-soft)]">
            {rfp.funder.logoUrl && (
              // eslint-disable-next-line @next/next/no-img-element -- a small logo from the API's storage
              <img
                src={rfp.funder.logoUrl}
                alt=""
                width={44}
                height={44}
                className="h-11 w-11 shrink-0 rounded-full bg-[var(--k-night-3)] object-cover ring-1 ring-[rgb(var(--k-text-rgb)/0.28)]"
              />
            )}
            <span>
              Funded by{' '}
              {rfp.funder.profileHref ? (
                <Link
                  href={rfp.funder.profileHref}
                  className="font-semibold text-[var(--k-text)] underline decoration-[color:var(--k-line-2)] underline-offset-4 transition-colors hover:decoration-current"
                >
                  {rfp.funder.name}
                </Link>
              ) : (
                <span className="font-semibold text-[var(--k-text)]">{rfp.funder.name}</span>
              )}
              {counts.length > 0 && (
                <span className="block tabular-nums text-[13.5px] text-[var(--k-mute)]">
                  {counts.join(' · ')}
                </span>
              )}
            </span>
          </p>
        )}

        <ProposalsPreview
          proposals={rfp.proposals}
          count={rfp.proposalCount}
          noun={{ one: 'letter', many: 'letters' }}
          theme={PROPOSALS_THEME}
        />
        {children}
      </div>
      <p className="flex items-center gap-2 border-t border-[color:var(--k-line)] bg-[rgb(var(--k-warm-rgb)/0.08)] px-5 py-3 text-[12.5px] leading-snug text-[var(--k-soft)] tablet:px-6">
        <BadgeCheck
          aria-hidden
          className="h-4 w-4 shrink-0 text-[var(--k-amber)]"
          strokeWidth={2}
        />
        {TAX_DEDUCTIBLE_LINE}
      </p>
    </div>
  );
}
