import type { ReactNode } from 'react';
import { BadgeCheck } from 'lucide-react';
import { formatUsd, statusLabel } from '@/components/RfpLanding/liveRfp';
import { HeroPeople } from '@/components/RfpLanding/RfpProposals';
import { AWARD, DOCUMENT_NAME, DOCUMENT_PLURAL } from '../data/content';
import { TAX_LINE, type RfpView } from '../data/rfp';

export function HeroCard({ rfp, children }: { rfp: RfpView; children: ReactNode }) {
  return (
    <div
      className="fz-rise fz-card mt-4 w-full max-w-[514px] rounded-[16px] p-4 text-left tablet:mt-7 tablet:p-5 min-[1100px]:p-6"
      style={{ '--i': 2 } as React.CSSProperties}
    >
      {rfp.grantId == null ? (
        <p className="fz-display text-[34px] leading-none">{statusLabel(rfp)}</p>
      ) : (
        <>
          <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
            <p className="flex flex-wrap items-baseline gap-x-2 text-[13px] min-[380px]:text-[14px] text-[var(--fz-soft)]">
              <span className="fz-display text-[29px] min-[380px]:text-[32px] leading-none text-[var(--fz-text)] lining-nums tablet:text-[36px] min-[900px]:text-[42px]">
                {AWARD}
              </span>
              proposed award
            </p>
            <span className="text-[13px] font-medium text-[var(--fz-soft)]">
              {formatUsd(rfp.totalUsd)} raised{rfp.status !== 'OPEN' && ` · ${statusLabel(rfp)}`}
            </span>
          </div>
          <HeroPeople
            rfp={rfp}
            noun={{ one: DOCUMENT_NAME, many: DOCUMENT_PLURAL }}
            theme="fz"
            className="mt-3 tablet:mt-4"
            ringClass="ring-[var(--fz-ground)]"
          />
        </>
      )}
      {children}
      {TAX_LINE && (
        <p className="mt-3 flex items-center gap-2 text-[12.5px] text-[var(--fz-soft)]">
          <BadgeCheck aria-hidden className="h-4 w-4 text-[var(--fz-mark)]" />
          {TAX_LINE}
        </p>
      )}
    </div>
  );
}
