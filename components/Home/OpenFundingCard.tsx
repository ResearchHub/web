import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Award, Plus } from 'lucide-react';
import { isAwardMechanism } from '@/components/Funding/lib/fundingMechanism';
import { AvatarStack } from '@/components/ui/AvatarStack';
import type { FeedEntry, FeedGrantContent } from '@/types/feed';
import { getGrantBadgeAmount } from '@/types/grant';
import { formatDeadline } from '@/utils/date';
import { buildWorkUrl } from '@/utils/url';
import { cn } from '@/utils/styles';

const usd = (amount: number) => `$${Math.round(amount).toLocaleString('en-US')}`;

interface OpenFundingCardProps {
  readonly entry: FeedEntry;
  /** Loads its cover straight away: the first cards on the page. */
  readonly priority?: boolean;
}

/**
 * One open RFP: its cover, funder, title, amount, whether it funds work or
 * is a prize pool, and the faces of the first few who applied. The whole
 * card links to the RFP's page.
 */
export function OpenFundingCard({ entry, priority = false }: OpenFundingCardProps) {
  const content = entry.content as FeedGrantContent;
  const { grant } = content;
  const href = buildWorkUrl({ id: content.id, slug: content.slug, contentType: 'funding_request' });
  const funder = grant.organization || content.organization;
  // Most open RFPs have no deadline; only one that does says so.
  const deadline = grant.endDate ? formatDeadline(grant.endDate) : null;
  const prize = isAwardMechanism(grant.fundingMechanism);
  const applicants = grant.applicants ?? [];

  return (
    <Link
      href={href}
      className="group/card flex flex-col overflow-hidden rounded-[14px] border border-gray-200 bg-white transition-[border-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:border-gray-300 hover:shadow-[0_10px_28px_-14px_rgba(15,23,42,0.22)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 motion-reduce:hover:translate-y-0"
    >
      <div className="relative aspect-[1.91/1] overflow-hidden border-b border-gray-100 bg-gradient-to-br from-primary-50 to-gray-50">
        {content.previewImage && (
          <Image
            src={content.previewImage}
            alt=""
            fill
            priority={priority}
            sizes="(min-width: 1024px) 360px, (min-width: 768px) 50vw, 100vw"
            className="object-cover transition-transform duration-500 group-hover/card:scale-[1.025] motion-reduce:group-hover/card:scale-100"
          />
        )}
      </div>

      <div className="flex flex-1 flex-col gap-2 px-[18px] py-4">
        {(funder || deadline) && (
          <div className="flex flex-wrap items-center gap-1.5 text-[13px] text-gray-500">
            {funder && <span>{funder}</span>}
            {funder && deadline && (
              <span aria-hidden className="h-[3px] w-[3px] rounded-full bg-gray-400" />
            )}
            {deadline && <span>{deadline}</span>}
          </div>
        )}
        <h3 className="line-clamp-2 text-[17px] font-semibold leading-[1.32] tracking-tight text-gray-900">
          {content.title}
        </h3>
        <div className="mt-auto flex items-baseline gap-2 pt-1">
          <strong className="text-[22px] font-semibold tracking-tight text-gray-900">
            {usd(getGrantBadgeAmount(grant).usd)}
          </strong>
          <span
            className={cn(
              'inline-flex items-center gap-1 rounded-md px-[7px] py-0.5 text-xs font-semibold',
              prize ? 'bg-amber-100 text-amber-800' : 'bg-gray-100 text-gray-500'
            )}
          >
            {prize && <Award className="h-3 w-3" aria-hidden />}
            {prize ? 'Prize pool' : 'Funding'}
          </span>
        </div>

        <div className="mt-1 flex items-center gap-2.5 border-t border-gray-100 pt-3 text-[13px] text-gray-500">
          {applicants.length === 0 ? (
            <span className="inline-flex items-center gap-2 whitespace-nowrap font-medium text-primary-700">
              <span className="grid h-[26px] w-[26px] place-items-center rounded-full border-[1.5px] border-dashed border-primary-300 text-primary-600">
                <Plus className="h-[13px] w-[13px]" aria-hidden />
              </span>
              Be the first to apply
            </span>
          ) : (
            <>
              <AvatarStack
                items={applicants.slice(0, 3).map(({ profile }) => ({
                  src: profile.profileImage || '',
                  alt: profile.fullName,
                }))}
                size="xs"
                maxItems={3}
                spacing={-8}
                showLabel={false}
                disableTooltip
              />
              <span>{applicants.length} applied</span>
            </>
          )}
          <span className="ml-auto inline-flex items-center gap-1 font-semibold text-primary-600 opacity-100 transition-[opacity,transform] duration-200 tablet:!-translate-x-1 tablet:!opacity-0 tablet:group-hover/card:!translate-x-0 tablet:group-hover/card:!opacity-100 tablet:group-focus-visible/card:!translate-x-0 tablet:group-focus-visible/card:!opacity-100">
            <span className="hidden mobile:!inline">Give or apply</span>
            <ArrowRight className="h-4 w-4" aria-hidden />
          </span>
        </div>
      </div>
    </Link>
  );
}
