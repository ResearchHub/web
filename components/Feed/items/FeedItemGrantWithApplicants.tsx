'use client';

import { FC, useState } from 'react';
import { countsTowardScore } from '@/components/work/lib/reviewScore';
import Image from 'next/image';
import Link from 'next/link';
import { FeedEntry, FeedGrantContent } from '@/types/feed';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { ArrowRight, CalendarOff, Star } from 'lucide-react';
import { cn } from '@/utils/styles';
import { RadiatingDot } from '@/components/ui/RadiatingDot';
import { Tooltip } from '@/components/ui/Tooltip';
import { PeerReviewTooltip } from '@/components/tooltips/PeerReviewTooltip';
import { buildWorkUrl, generateSlug } from '@/utils/url';
import { useCurrencyPreference } from '@/contexts/CurrencyPreferenceContext';
import { useExchangeRate } from '@/contexts/ExchangeRateContext';
import { formatCurrency } from '@/utils/currency';
import { Application } from '@/types/funding';
import { getGrantBadgeAmount } from '@/types/grant';
import { isAwardMechanism } from '@/components/Funding/lib/fundingMechanism';
import { getRaisingGoalUsd } from '@/components/Funding/lib/raisingGoals';

interface FeedItemGrantWithApplicantsProps {
  entry: FeedEntry;
  className?: string;
  /** Apply footer is for public browse contexts (`/fund`). Hide it on owner dashboards. */
  showApplyCta?: boolean;
}

const VISIBLE_PROPOSALS = 3;

function formatCompact(amount: number, showUSD: boolean, exchangeRate: number): string {
  return formatCurrency({ amount, showUSD, exchangeRate, skipConversion: true, shorten: true });
}

interface ProposalRowProps {
  application: Application;
  showUSD: boolean;
  exchangeRate: number;
  isLast: boolean;
  /** An award RFP's proposals ask for nothing: the funder sets the award. */
  showAsk: boolean;
}

const ProposalRow: FC<ProposalRowProps> = ({
  application,
  showUSD,
  exchangeRate,
  isLast,
  showAsk,
}) => {
  const { profile, fundraise: fundraiseRaw } = application;
  const fundraise = fundraiseRaw!;

  const askAmount = showUSD
    ? Math.round(fundraise.goalAmount.usd)
    : Math.round(fundraise.goalAmount.rsc);

  const proposalHref = buildWorkUrl({
    id: application.preregistrationPostId,
    contentType: 'preregistration',
    slug: fundraise.title ? generateSlug(fundraise.title) : undefined,
  });

  const assessedReviews = (application.reviews ?? []).filter(countsTowardScore);
  const reviewAvg =
    assessedReviews.length > 0
      ? assessedReviews.reduce((sum, r) => sum + r.score, 0) / assessedReviews.length
      : 0;
  const hasAssessedReviews = assessedReviews.length > 0;

  return (
    <Link
      href={proposalHref}
      className={cn(
        'grid items-center gap-3 pr-5 py-2.5 hover:bg-gray-50/80 transition-colors cursor-pointer',
        showAsk ? 'grid-cols-[56px_1fr] sm:grid-cols-[72px_1fr]' : 'grid-cols-1 pl-5',
        !isLast && 'border-b border-gray-100'
      )}
    >
      {/* Ask amount — no left padding on the row, so the value sits equidistant
          between the card edge and the divider */}
      {showAsk && (
        <div className="text-center py-1 border-r border-gray-200">
          <div className="text-sm font-extrabold font-mono tracking-tight text-gray-900">
            {formatCompact(askAmount, showUSD, exchangeRate)}
          </div>
          <div className="text-[8.5px] font-bold uppercase text-gray-400 tracking-wide">ask</div>
        </div>
      )}

      {/* Title + author + org + score */}
      <div className="min-w-0">
        <p className="text-[12.5px] font-bold text-gray-900 line-clamp-2 sm:truncate leading-snug mb-0.5">
          {fundraise.title || profile.fullName}
        </p>
        <div className="flex items-center gap-1.5">
          <Avatar src={profile.profileImage || ''} alt={profile.fullName} size="xxs" />
          {/* Desktop: always show name */}
          <span className="text-[12px] text-gray-500 truncate hidden sm:inline">
            {profile.fullName}
          </span>
          {fundraise.nonprofit?.name ? (
            <>
              {/* Desktop: separator between name and org */}
              <span className="text-gray-300 hidden sm:inline">·</span>
              {/* Both: org name (mobile primary label) */}
              <span className="text-[11px] text-gray-500 truncate">{fundraise.nonprofit.name}</span>
            </>
          ) : (
            /* Mobile fallback: name when no org */
            <span className="text-[12px] text-gray-500 truncate sm:hidden">{profile.fullName}</span>
          )}
          {hasAssessedReviews && (
            <>
              <span className="text-gray-300">·</span>
              <Tooltip
                content={
                  <PeerReviewTooltip
                    reviews={assessedReviews}
                    averageScore={reviewAvg}
                    href={proposalHref}
                  />
                }
                position="top"
                width="w-[320px]"
              >
                <span
                  className="inline-flex items-center gap-1 text-[12px] text-gray-600 whitespace-nowrap cursor-help"
                  onClick={(e) => e.stopPropagation()}
                >
                  <Star size={12} className="fill-amber-400 text-amber-400" />
                  {reviewAvg.toFixed(1)}
                </span>
              </Tooltip>
            </>
          )}
        </div>
      </div>
    </Link>
  );
};

export const FeedItemGrantWithApplicants: FC<FeedItemGrantWithApplicantsProps> = ({
  entry,
  className,
  showApplyCta = true,
}) => {
  const { showUSD } = useCurrencyPreference();
  const { exchangeRate } = useExchangeRate();
  const [expanded, setExpanded] = useState(false);

  const content = entry.content as FeedGrantContent;
  const grant = content.grant;

  if (!grant) {
    return null;
  }

  const href = buildWorkUrl({
    id: content.id,
    contentType: 'funding_request',
    slug: content.slug,
  });

  const allProposals = grant.applicants?.filter((a) => a.fundraise) ?? [];
  const shown = expanded ? allProposals : allProposals.slice(0, VISIBLE_PROPOSALS);
  const remaining = allProposals.length - VISIBLE_PROPOSALS;
  const hasProposals = allProposals.length > 0;

  const isClosed = grant.status === 'CLOSED' || grant.isExpired || !grant.isActive;
  const isAward = isAwardMechanism(grant.fundingMechanism);

  // An open RFP raising toward a goal leads with the goal, any other with its money.
  const goalUsd = isClosed ? null : getRaisingGoalUsd(content.id);
  const badgeAmount = getGrantBadgeAmount(grant);
  const goalRsc = goalUsd != null && exchangeRate > 0 ? goalUsd / exchangeRate : null;
  const budgetAmount = Math.round(
    showUSD ? (goalUsd ?? badgeAmount.usd) : (goalRsc ?? badgeAmount.rsc)
  );
  const isRaising = goalUsd != null && (showUSD || goalRsc != null);

  const totalRequested = allProposals.reduce((sum, a) => {
    const ask = showUSD ? (a.fundraise?.goalAmount.usd ?? 0) : (a.fundraise?.goalAmount.rsc ?? 0);
    return sum + ask;
  }, 0);

  return (
    <div
      className={cn(
        'bg-white rounded-[14px] overflow-hidden border border-gray-200 shadow-[0_1px_3px_rgba(0,0,0,0.04)]',
        className
      )}
      data-testid="grant-card"
    >
      {/* Cover image, with the title bar underneath it */}
      <Link href={href} className="group block">
        <div className="relative h-[160px] overflow-hidden bg-gray-900">
          {content.previewImage ? (
            <Image
              src={content.previewImage}
              alt={content.title}
              fill
              className="object-cover transition-transform duration-300 group-hover:scale-105"
              sizes="(max-width: 768px) 100vw, 660px"
            />
          ) : (
            <div
              className="absolute inset-0"
              style={{
                background:
                  'radial-gradient(ellipse at 25% 35%, rgba(251,146,60,0.55) 0%, transparent 50%), ' +
                  'radial-gradient(ellipse at 55% 55%, rgba(59,130,246,0.45) 0%, transparent 45%), ' +
                  'radial-gradient(ellipse at 80% 20%, rgba(244,63,94,0.35) 0%, transparent 40%), ' +
                  'linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%)',
              }}
            />
          )}

          {isClosed && (
            <div className="absolute top-3 left-3 z-10">
              <span className="inline-flex items-center gap-1 bg-gray-500/90 text-white text-[11px] border border-gray-400/80 font-semibold px-2 py-0.5 rounded-md shadow-sm">
                <CalendarOff size={11} />
                Ended
              </span>
            </div>
          )}
        </div>

        {/* Title bar */}
        <div className="flex items-start justify-between gap-4 px-5 py-2.5 border-b border-gray-100">
          <div className="min-w-0">
            <div className="text-[9px] uppercase tracking-wider font-semibold text-gray-500 truncate">
              {grant.organization || content.organization || 'ResearchHub Grant'}
            </div>
            <div className="text-base font-extrabold text-gray-900 tracking-tight leading-snug line-clamp-2 group-hover:text-primary-600 transition-colors">
              {grant.shortTitle || content.title}
            </div>
          </div>
          <div className="flex-shrink-0 self-stretch flex flex-col text-right">
            <div className="text-[9px] uppercase tracking-wider font-semibold text-gray-500 whitespace-nowrap">
              {isRaising ? (
                'Raising'
              ) : isAward ? (
                'Prize pool'
              ) : (
                <>
                  <span className="sm:hidden">Funding</span>
                  <span className="hidden sm:inline">Available Funding</span>
                </>
              )}
            </div>
            <div className="flex-1 flex items-center justify-end">
              <span className="text-base font-extrabold font-mono text-emerald-600 leading-snug">
                {formatCompact(budgetAmount, showUSD, exchangeRate)}
              </span>
            </div>
          </div>
        </div>
      </Link>

      {/* Proposal rows */}
      {hasProposals && (
        <>
          <div className="px-5 py-2 border-b border-gray-100 bg-gray-50/80">
            <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">
              Applicant Proposals
            </span>
          </div>
          <div>
            {shown.map((application, i) => (
              <ProposalRow
                key={`${application.profile.id}-${application.fundraise!.id}-${i}`}
                application={application}
                showUSD={showUSD}
                exchangeRate={exchangeRate}
                showAsk={!isAward}
                isLast={
                  i === shown.length - 1 && (expanded || allProposals.length <= VISIBLE_PROPOSALS)
                }
              />
            ))}
            {!expanded && remaining > 0 && (
              <button
                type="button"
                onClick={() => setExpanded(true)}
                className="w-full px-5 py-2.5 text-center text-xs font-semibold text-blue-500 hover:bg-gray-50/80 transition-colors border-t border-gray-100 cursor-pointer"
              >
                Show {remaining} more proposal{remaining > 1 ? 's' : ''}
              </button>
            )}
            {expanded && remaining > 0 && (
              <button
                type="button"
                onClick={() => setExpanded(false)}
                className="w-full px-5 py-2.5 text-center text-xs font-semibold text-gray-400 hover:bg-gray-50/80 transition-colors border-t border-gray-100 cursor-pointer"
              >
                Show less
              </button>
            )}
          </div>
        </>
      )}

      {/* No proposals — experts invited state */}
      {!hasProposals && !isClosed && (
        <div className={cn('px-5 py-4 bg-gray-50/50', showApplyCta && 'border-b border-gray-100')}>
          <div className="flex items-center justify-center gap-2 mb-1.5">
            <RadiatingDot color="bg-emerald-500" size="sm" />
            <span className="text-[11px] font-semibold text-gray-700">
              Experts have been invited to apply
            </span>
          </div>
          <p className="text-[11px] text-gray-600 text-center">
            Anyone can apply. be the first to submit yours.
          </p>
        </div>
      )}

      {/* Footer — Apply CTA */}
      {showApplyCta && !isClosed && (
        <div className="flex items-center justify-between px-5 py-2.5 border-t border-gray-100">
          <span className="text-[11px] text-gray-400">
            {hasProposals
              ? `${allProposals.length} proposal${allProposals.length !== 1 ? 's' : ''}${
                  isAward
                    ? ''
                    : ` · ${formatCompact(Math.round(totalRequested), showUSD, exchangeRate)} total requested`
                }`
              : 'Rolling funding · Apply anytime'}
          </span>
          <Link href={href}>
            <Button variant="dark" size="sm" className="gap-1">
              Apply
              <ArrowRight size={14} />
            </Button>
          </Link>
        </div>
      )}
    </div>
  );
};
