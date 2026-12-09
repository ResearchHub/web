'use client';

import { FC, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Clock, Info, PenLine } from 'lucide-react';
import { getActivityBounty, getActivityWork } from '@/components/Activity/lib/activityWork.utils';
import { BountyDetailsModal } from '@/components/Bounty/BountyInfo';
import { getBountyDisplayAmount } from '@/components/Bounty/lib/bountyUtil';
import {
  AMOUNT,
  CARD_BODY,
  CARD_COVER,
  CARD_SHELL,
  MONEY_GREEN,
} from '@/components/Home/OpenFundingCard';
import { CARD_BYLINE, CardAuthor } from '@/components/Home/proposals/OpenProposalCard';
import { Button } from '@/components/ui/Button';
import { CoverBadge } from '@/components/work/WorkCover';
import { useCurrencyPreference } from '@/contexts/CurrencyPreferenceContext';
import { useExchangeRate } from '@/contexts/ExchangeRateContext';
import { useNavigation } from '@/contexts/NavigationContext';
import { formatCurrency } from '@/utils/currency';
import { getRemainingDays, isDeadlineInFuture } from '@/utils/date';
import { cn } from '@/utils/styles';
import { buildAuthorUrl, buildWorkUrl } from '@/utils/url';
import type { Bounty } from '@/types/bounty';
import type { FeedEntry } from '@/types/feed';

interface BountyWorkCardProps {
  entry: FeedEntry;
  /** Fired when the user opens the work, for feed click analytics. */
  onNavigate?: () => void;
}

interface BountyStatus {
  label: string;
  isActive: boolean;
  urgent: boolean;
}

/**
 * A bounty is worth acting on while it is open and unexpired; one in assessment
 * is still live but closed to new submissions.
 */
function resolveStatus(bounty: Bounty): BountyStatus {
  if (bounty.status === 'ASSESSMENT') {
    return { label: 'In assessment', isActive: true, urgent: false };
  }

  if (bounty.status !== 'OPEN') {
    return { label: 'Ended', isActive: false, urgent: false };
  }

  if (bounty.expirationDate && !isDeadlineInFuture(bounty.expirationDate)) {
    return { label: 'Ended', isActive: false, urgent: false };
  }

  const days = getRemainingDays(bounty.expirationDate ?? null);
  if (days == null) {
    return { label: 'Open', isActive: true, urgent: false };
  }

  const whole = Math.floor(days);
  return {
    label: days < 1 ? '< 1 day left' : `${whole} day${whole === 1 ? '' : 's'} left`,
    isActive: true,
    urgent: days < 3,
  };
}

/**
 * A bounty on the peer review page, built like the homepage's proposal cards:
 * the work's cover with the time left in its corner, its author's face on the
 * cover's edge, its title, then the reward in green beside Details and the
 * button to submit. The title's link stretches over the card, so the card
 * opens the work while the buttons stay buttons.
 */
export const BountyWorkCard: FC<BountyWorkCardProps> = ({ entry, onNavigate }) => {
  const router = useRouter();
  const { showUSD } = useCurrencyPreference();
  const { exchangeRate } = useExchangeRate();
  const { updateLastClickedEntryId } = useNavigation();
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);

  const work = getActivityWork(entry);
  const bounty = getActivityBounty(entry);

  if (!work || !bounty) return null;

  const entryId = String(entry.id);
  const isReviewBounty = bounty.bountyType === 'REVIEW';
  const isQuestion = (entry.content as { postType?: string }).postType === 'QUESTION';
  const status = resolveStatus(bounty);
  const author = work.authors?.[0];
  // Names without a profile (id 0) are not links.
  const profileHref = author?.id ? buildAuthorUrl(author.id) : null;

  const { amount: displayAmount, isFoundation } = getBountyDisplayAmount(
    bounty,
    exchangeRate,
    showUSD
  );
  const reward = formatCurrency({
    amount: Math.round(displayAmount),
    showUSD,
    exchangeRate,
    skipConversion: true,
    shorten: true,
  });
  // The Foundation pays its flat amount for each accepted review; anyone
  // else's bounty is one reward, however they split it.
  const rewardWord = isFoundation && isReviewBounty ? 'per review' : 'reward';

  const ctaLabel = isQuestion ? 'Answer' : isReviewBounty ? 'Add Review' : 'Solve';

  const handleNavigate = () => {
    updateLastClickedEntryId(entryId);
    onNavigate?.();
  };

  const handleAddSolutionClick = () => {
    handleNavigate();
    const url = buildWorkUrl({
      id: work.id,
      slug: work.slug,
      contentType: isQuestion ? 'question' : work.documentType,
      tab: isQuestion ? 'conversation' : 'reviews',
    });
    router.push(`${url}?focus=true`);
  };

  return (
    <article data-entry-id={entryId} data-testid="bounty-card" className={CARD_SHELL}>
      <div
        className={cn(
          CARD_COVER,
          'relative overflow-hidden border-b border-gray-100 bg-gradient-to-br from-primary-50 to-gray-50'
        )}
      >
        {work.imageUrl && (
          <Image
            src={work.imageUrl}
            alt=""
            fill
            sizes="(min-width: 1320px) 442px, (min-width: 768px) 50vw, 100vw"
            className="object-cover transition-transform duration-500 group-hover/card:scale-[1.025] motion-reduce:group-hover/card:scale-100"
          />
        )}
        <span className="absolute left-2.5 top-2.5">
          <CoverBadge>
            <Clock
              className={cn('h-3 w-3', status.urgent ? 'text-amber-600' : 'text-gray-500')}
              aria-hidden
            />
            <span className={cn(status.urgent && 'text-amber-800')}>{status.label}</span>
          </CoverBadge>
        </span>
      </div>

      <div className={CARD_BODY}>
        {author && (
          <div className={cn(CARD_BYLINE, '-mt-[34px]')}>
            <CardAuthor
              name={author.fullName}
              src={author.profileImage}
              profileHref={profileHref}
            />
          </div>
        )}
        <h3 className="line-clamp-2 text-[15px] font-semibold leading-[1.32] tracking-tight text-gray-900">
          {/* Stretched over the card: the whole card opens the work. */}
          <Link
            href={work.href}
            onClick={handleNavigate}
            className="outline-none after:absolute after:inset-0 after:content-['']"
          >
            {work.title}
          </Link>
        </h3>

        <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-2 pt-3">
          <p className="flex min-w-0 flex-wrap items-baseline gap-x-1.5 text-[12.5px] text-gray-500">
            <strong className={cn(AMOUNT, MONEY_GREEN, 'text-[18px] font-semibold tracking-tight')}>
              {showUSD ? reward : `${reward} RSC`}
            </strong>
            {rewardWord}
          </p>
          {/* Above the stretched link, so a click on a button is the button's. */}
          <span className="relative z-[1] ml-auto flex shrink-0 items-center gap-1.5">
            {/* An icon alone, so the reward and both buttons share one line on any card. */}
            <Button
              variant="outlined"
              size="sm"
              onClick={() => setIsDetailsOpen(true)}
              aria-label="Details"
              title="Details"
              className="h-7 w-7 px-0"
            >
              <Info className="h-3.5 w-3.5" aria-hidden />
            </Button>
            {status.isActive && (
              <Button
                variant="dark"
                size="sm"
                onClick={handleAddSolutionClick}
                className="h-7 gap-1.5 px-2.5 text-[13px] font-semibold"
              >
                <PenLine className="h-3.5 w-3.5" aria-hidden />
                {ctaLabel}
              </Button>
            )}
          </span>
        </div>
      </div>

      <BountyDetailsModal
        isOpen={isDetailsOpen}
        onClose={() => setIsDetailsOpen(false)}
        content={bounty.comment?.content}
        contentFormat={bounty.comment?.contentFormat}
        bountyType={bounty.bountyType}
        displayAmount={displayAmount}
        showUSD={showUSD}
        deadlineLabel={status.label}
        onAddSolutionClick={handleAddSolutionClick}
        buttonText={ctaLabel}
        isActive={status.isActive}
      />
    </article>
  );
};
