'use client';

import Image from 'next/image';
import Link from 'next/link';
import { Coins, FileUp } from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { AvatarStack } from '@/components/ui/AvatarStack';
import { Button } from '@/components/ui/Button';
import type { FeedEntry, FeedGrantContent } from '@/types/feed';
import type { Application } from '@/types/funding';
import { getGrantBadgeAmount } from '@/types/grant';
import { formatDeadline } from '@/utils/date';
import { buildWorkUrl, generateSlug } from '@/utils/url';
import { cn } from '@/utils/styles';
import { useRfpBackers } from './useRfpBackers';

/** The cover's shape: wider than a share image, so the card stays short. */
export const CARD_COVER = 'aspect-[2.8/1]';

/** The two-column grid the homepage's cards sit in. */
export const CARD_GRID = 'grid grid-cols-1 gap-4 tablet:!grid-cols-2';

/** A card's frame, lifting on hover; its title's link is stretched over it. */
export const CARD_SHELL =
  'group/card relative flex flex-col overflow-hidden rounded-[13px] border border-gray-200 bg-white transition-[border-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:border-gray-300 hover:shadow-[0_10px_28px_-14px_rgba(15,23,42,0.22)] has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-primary-500 has-[a:focus-visible]:ring-offset-2 motion-reduce:hover:translate-y-0';

/** The grid's placeholder while its cards load. */
export function CardGridSkeleton({ count = 6 }: { readonly count?: number }) {
  return (
    <div className={CARD_GRID} aria-busy>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="overflow-hidden rounded-[14px] border border-gray-200 bg-white">
          <div className={cn(CARD_COVER, 'animate-pulse bg-gray-100')} />
          <div className="space-y-2.5 p-4">
            <div className="h-3 w-1/3 animate-pulse rounded bg-gray-100" />
            <div className="h-4 w-4/5 animate-pulse rounded bg-gray-100" />
            <div className="h-6 w-1/4 animate-pulse rounded bg-gray-100" />
          </div>
        </div>
      ))}
    </div>
  );
}

/** A whole-dollar amount, as the cards and the hero show it: $27,596. */
export const usd = (amount: number) => `$${Math.round(amount).toLocaleString('en-US')}`;

interface OpenFundingCardProps {
  readonly entry: FeedEntry;
  /** Loads its cover straight away: the first cards on the page. */
  readonly priority?: boolean;
  /** Opens the pool's Add to pool panel; absent when the RFP's pool is not open. */
  readonly onContribute?: () => void;
  /** Starts a proposal for this RFP in the workspace. */
  readonly onApply: () => void;
  /** Lists a few of the proposals sent to it. */
  readonly showProposals?: boolean;
}

const PROPOSALS_ON_CARD = 2;

type SentProposal = Application & {
  preregistrationPostId: number;
  fundraise: NonNullable<Application['fundraise']>;
};

const isSentProposal = (application: Application): application is SentProposal =>
  application.preregistrationPostId != null && application.fundraise != null;

/** A few of the proposals sent to an RFP, each opening its own page. */
function SentProposals({ proposals }: { readonly proposals: readonly SentProposal[] }) {
  return (
    <ul className="relative z-[1] -mx-3.5 my-1 border-y border-gray-100 py-0.5">
      {proposals.map(({ id, profile, preregistrationPostId, fundraise }) => (
        <li key={id}>
          <Link
            href={buildWorkUrl({
              id: preregistrationPostId,
              contentType: 'preregistration',
              slug: generateSlug(fundraise.title),
            })}
            className="flex items-center gap-2 px-3.5 py-1.5 text-[12.5px] transition-colors hover:bg-gray-50"
          >
            <Avatar src={profile.profileImage || ''} alt={profile.fullName} size="xxs" />
            <span className="min-w-0 flex-1 truncate text-gray-700">{fundraise.title}</span>
            {fundraise.goalAmount.usd > 0 && (
              <span className="shrink-0 text-gray-400">asks {usd(fundraise.goalAmount.usd)}</span>
            )}
          </Link>
        </li>
      ))}
    </ul>
  );
}

/**
 * One open RFP: its cover, funder, title, who applied (or, until someone
 * has, who backed its pool), its amount, and Contribute and Apply. The title's link stretches over the whole card, so the card opens
 * the RFP's page while the two buttons stay buttons of their own.
 */
export function OpenFundingCard({
  entry,
  priority = false,
  onContribute,
  onApply,
  showProposals = false,
}: OpenFundingCardProps) {
  const content = entry.content as FeedGrantContent;
  const { grant } = content;
  const href = buildWorkUrl({ id: content.id, slug: content.slug, contentType: 'funding_request' });
  const funder = grant.organization || content.organization;
  // Most open RFPs have no deadline; only one that does says so.
  const deadline = grant.endDate ? formatDeadline(grant.endDate) : null;
  const applicants = grant.applicants ?? [];
  const sent = showProposals ? applicants.filter(isSentProposal).slice(0, PROPOSALS_ON_CARD) : [];
  const { ref, backers, loading } = useRfpBackers(
    content.id,
    grant.fundingPool,
    applicants.length === 0
  );

  return (
    <article ref={ref} className={CARD_SHELL}>
      <div
        className={cn(
          CARD_COVER,
          'relative overflow-hidden border-b border-gray-100 bg-gradient-to-br from-primary-50 to-gray-50'
        )}
      >
        {content.previewImage && (
          <Image
            src={content.previewImage}
            alt=""
            fill
            priority={priority}
            sizes="(min-width: 1200px) 320px, (min-width: 768px) 50vw, 100vw"
            className="object-cover transition-transform duration-500 group-hover/card:scale-[1.025] motion-reduce:group-hover/card:scale-100"
          />
        )}
      </div>

      <div className="flex flex-1 flex-col gap-1 px-3.5 pb-3 pt-2.5">
        {(funder || deadline) && (
          <div className="flex min-w-0 items-center gap-1.5 text-[12.5px] text-gray-500">
            {funder && <span className="truncate">{funder}</span>}
            {funder && deadline && (
              <span aria-hidden className="h-[3px] w-[3px] rounded-full bg-gray-400" />
            )}
            {deadline && <span className="shrink-0">{deadline}</span>}
          </div>
        )}
        <h3 className="line-clamp-2 text-[15px] font-semibold leading-[1.32] tracking-tight text-gray-900">
          {/* Stretched over the card: the whole card opens the RFP. */}
          <Link
            href={href}
            className="outline-none after:absolute after:inset-0 after:content-['']"
          >
            {content.title}
          </Link>
        </h3>

        <div className="flex min-h-[22px] flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] text-gray-500">
          {applicants.length > 0 ? (
            <People
              faces={applicants.map(({ profile }) => ({
                src: profile.profileImage || '',
                alt: profile.fullName,
              }))}
              label={`${applicants.length} applied`}
            />
          ) : backers && backers.total > 0 ? (
            <People
              faces={backers.top.map(({ fullName, profileImage }) => ({
                src: profileImage,
                alt: fullName,
              }))}
              label={`${backers.total} ${backers.total === 1 ? 'backer' : 'backers'}`}
            />
          ) : (
            !loading && <span>No applicants yet</span>
          )}
        </div>

        {sent.length > 0 && <SentProposals proposals={sent} />}

        <div className="mt-auto flex flex-wrap items-center gap-x-2 gap-y-2 pt-1">
          <strong className="text-[19px] font-semibold tracking-tight text-gray-900">
            {usd(getGrantBadgeAmount(grant).usd)}
          </strong>
          {/* Above the stretched link, so a click on them is theirs. Contribute
              leads, as the pool card's Add to pool does on the RFP page. */}
          <span className="relative z-[1] ml-auto flex shrink-0 items-center gap-1.5">
            {onContribute && (
              <Button
                size="sm"
                onClick={onContribute}
                aria-label={`Contribute to ${content.title}`}
                className="h-7 gap-1.5 px-2.5 text-[13px] font-semibold"
              >
                <Coins className="h-3.5 w-3.5" aria-hidden />
                Contribute
              </Button>
            )}
            <Button
              variant="outlined"
              size="sm"
              onClick={onApply}
              aria-label={`Apply to ${content.title}`}
              className="h-7 gap-1.5 px-2.5 text-[13px] font-semibold"
            >
              <FileUp className="h-3.5 w-3.5" aria-hidden />
              Apply
            </Button>
          </span>
        </div>
      </div>
    </article>
  );
}

/** A few faces and what they did: the backers of the pool, or who applied. */
function People({
  faces,
  label,
}: {
  readonly faces: readonly { src: string; alt: string }[];
  readonly label: string;
}) {
  return (
    <span className="flex min-w-0 items-center gap-1.5">
      <AvatarStack
        items={faces.slice(0, 3).map((face) => ({ ...face }))}
        size="xs"
        maxItems={3}
        spacing={-8}
        showLabel={false}
        disableTooltip
      />
      <span className="truncate">{label}</span>
    </span>
  );
}
