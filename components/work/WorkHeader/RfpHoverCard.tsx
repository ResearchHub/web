'use client';

import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { formatFundingAmount } from '@/components/Funding/lib/fundingAmounts';
import { Tooltip } from '@/components/ui/Tooltip';
import { useCurrencyPreference } from '@/contexts/CurrencyPreferenceContext';
import type { LinkedGrant } from '@/types/work';

/**
 * The RFP a proposal answers, as a card: its cover, name, who funds it, what
 * its pool has raised and how many proposals it has. The whole card opens it.
 */
function RfpCard({ grant, title, href }: { grant: LinkedGrant; title: string; href: string }) {
  const { showUSD } = useCurrencyPreference();
  const raised = grant.fundingPool?.amountRaised;
  const isOpen = grant.status === 'OPEN';

  return (
    <Link href={href} className="group block text-left">
      {grant.imageUrl && (
        <div className="relative aspect-[3/1] w-full overflow-hidden bg-gray-100">
          <Image src={grant.imageUrl} alt="" fill sizes="320px" className="object-cover" />
        </div>
      )}
      <div className="p-4">
        <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-gray-500">
          <span
            aria-hidden
            className={isOpen ? 'h-1.5 w-1.5 rounded-full bg-emerald-500' : 'hidden'}
          />
          {isOpen ? 'Open RFP' : 'RFP · Closed'}
        </p>
        <p className="mt-1 text-[15px] font-semibold leading-snug text-gray-900 group-hover:text-primary-700">
          {title}
        </p>
        {grant.organization && (
          <p className="mt-0.5 text-[13px] text-gray-500">by {grant.organization}</p>
        )}
        <div className="mt-3 flex items-center gap-4 text-[13px] text-gray-600">
          {raised && raised.usd > 0 && (
            <span>
              <span className="font-mono font-semibold text-gray-900">
                {formatFundingAmount(raised, showUSD)}
              </span>{' '}
              in the pool
            </span>
          )}
          {grant.applicantCount > 0 && (
            <span>
              <span className="font-semibold text-gray-900">{grant.applicantCount}</span>{' '}
              {grant.applicantCount === 1 ? 'proposal' : 'proposals'}
            </span>
          )}
        </div>
        <p className="mt-3 flex items-center gap-1 text-[13px] font-semibold text-primary-600">
          View the RFP
          <ArrowRight
            className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
            aria-hidden
          />
        </p>
      </div>
    </Link>
  );
}

/**
 * The RFP's name, which shows its card on hover (a tap on touch screens) and
 * opens it on click.
 */
export function RfpHoverCard({
  grant,
  title,
  href,
}: {
  grant: LinkedGrant;
  title: string;
  href: string;
}) {
  return (
    <Tooltip
      wrapperAs="span"
      position="bottom"
      width="w-80"
      delay={250}
      hideDelay={150}
      className="overflow-hidden !rounded-xl !p-0 !text-left shadow-lg"
      content={<RfpCard grant={grant} title={title} href={href} />}
    >
      <Link
        href={href}
        className="font-medium text-gray-900 underline decoration-gray-300 decoration-dotted underline-offset-[3px] hover:text-primary-700 hover:decoration-primary-400"
      >
        {title}
      </Link>
    </Tooltip>
  );
}
