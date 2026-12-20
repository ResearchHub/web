'use client';

import { ReactNode, useState } from 'react';
import { Share, MoreHorizontal, Lightbulb } from 'lucide-react';
import { HeroHeader } from '@/components/ui/HeroHeader';
import { Tooltip } from '@/components/ui/Tooltip';
import { WorkCover, type CoverEyebrowFace } from '@/components/work/WorkCover';
import { Work } from '@/types/work';
import { getWorkShareImageUrl } from '@/lib/metadata-helpers';
import { WorkMetadata } from '@/services/metadata.service';
import { useShareModalContext } from '@/contexts/ShareContext';
import { useCurrencyPreference } from '@/contexts/CurrencyPreferenceContext';
import { useExchangeRate } from '@/contexts/ExchangeRateContext';
import { buildWorkUrl } from '@/utils/url';
import { buildPublicSharePath, getPublicShareBlockReason, usesAiSharePost } from '@/utils/share';
import { formatRSC } from '@/utils/number';
import {
  findLatestFoundationBounty,
  getBountyDisplayAmount,
} from '@/components/Bounty/lib/bountyUtil';
import { BaseMenu, BaseMenuItem } from '@/components/ui/form/BaseMenu';
import { useShareToken } from '@/hooks/useShareToken';
import { cn } from '@/utils/styles';
import toast from 'react-hot-toast';

import { useWorkPermissions } from './WorkHeaderHooks';
import { useWorkHeaderMenuItems } from './useWorkHeaderMenu';
import { WorkHeaderSubtitle } from './WorkHeaderSubtitle';
import { WorkHeaderBountyEyebrow } from './WorkHeaderBountyEyebrow';
import { PendingReviewBadge } from './PendingReviewBadge';
import { WorkHeaderModals } from './WorkHeaderModals';
import { WorkTabs } from '@/components/work/WorkTabs';
import { useWorkTab } from './WorkTabContext';

interface WorkHeaderProps {
  work: Work;
  metadata: WorkMetadata;
  className?: string;
  preTitle?: ReactNode;
  subtitle?: ReactNode;
  additionalMenuItems?: ReactNode;
  tabs?: ReactNode;
  reviewsTabUrl?: string;
  /**
   * Show the work as a large image cover with its title on it, instead of the
   * hero header. Tabs, subtitle and primary action are left to the page.
   */
  cover?: {
    imageUrl?: string;
    /** The small line over the title. */
    eyebrow?: string;
    /** A small face before it. */
    eyebrowFace?: CoverEyebrowFace;
    /** In the cover's corner, e.g. "Closed"; unset, a foundation bounty's badge if it has one. */
    badges?: ReactNode;
    /** A click on the image opens it full screen. */
    zoomable?: boolean;
  };
  /**
   * Show the title at the top of the page's own column, with no cover or band
   * behind it, the buttons beside it. Tabs, subtitle and primary action are
   * left to the page, as with a cover.
   */
  inline?: {
    /** The line over the title, e.g. the RFP it answers. */
    lead?: ReactNode;
    /** Beside the lead, e.g. "Fundraise closed"; unset, a foundation bounty's badge if it has one. */
    badges?: ReactNode;
  };
  /**
   * Lay the header out yourself: gets Share and the menu, quiet as beside an
   * inline title, and the badges, and returns the header (a proposal's hero).
   */
  renderHeader?: (parts: { actions: ReactNode; badges: ReactNode }) => ReactNode;
  /**
   * The work's details open in a sheet from the header (WorkInsightsDrawer).
   * A page that has no such sheet leaves the button out.
   */
  hideInsightsButton?: boolean;
  /**
   * The page shows the work's details in its right sidebar from 1024px up, so
   * the Insights button is only for narrower screens.
   */
  insightsInSidebar?: boolean;
  /**
   * The page's box, as PageLayout's `contentWidth`, for the hero header to
   * span. A cover always spans a cover page's (see WorkCover).
   */
  contentWidth?: 'narrow' | 'document';
}

export function WorkHeader({
  work,
  metadata,
  className,
  preTitle,
  subtitle: subtitleOverride,
  additionalMenuItems,
  tabs: tabsOverride,
  reviewsTabUrl: reviewsTabUrlOverride,
  cover,
  inline,
  renderHeader,
  hideInsightsButton = false,
  insightsInSidebar = false,
  contentWidth = 'narrow',
}: WorkHeaderProps) {
  const [isTipModalOpen, setIsTipModalOpen] = useState(false);
  const [isFlagModalOpen, setIsFlagModalOpen] = useState(false);

  const { showShareModal } = useShareModalContext();
  const shareToken = useShareToken();

  const { showUSD } = useCurrencyPreference();
  const { exchangeRate } = useExchangeRate();

  const permissions = useWorkPermissions(work);

  const {
    menuItems,
    showFundraiseActionModal,
    closeFundraiseModal,
    confirmFundraiseAction,
    fundraiseModalConfig,
    showReopenModal,
    closeReopenModal,
    confirmReopenFundraise,
    isReopeningFundraise,
    showCloseGrantModal,
    closeCloseGrantModal,
    confirmCloseGrant,
    isClosingGrant,
    showInviteExpertsModal,
    closeInviteExpertsModal,
    inviteExpertsGrantId,
    showRefundPoolModal,
    closeRefundPoolModal,
    refundPoolId,
  } = useWorkHeaderMenuItems({
    work,
    metadata,
    permissions,
    onOpenFlagModal: () => setIsFlagModalOpen(true),
  });

  const foundationBounty = findLatestFoundationBounty(metadata.bounties);

  const bountyDisplay = (() => {
    if (!foundationBounty) return '';
    const { amount } = getBountyDisplayAmount(foundationBounty, exchangeRate, showUSD);
    return showUSD ? `$${amount}` : `${formatRSC({ amount, shorten: true, round: true })} RSC`;
  })();

  const reviewsUrl = buildWorkUrl({
    id: work.id,
    contentType: work.contentType,
    slug: work.slug,
    tab: 'bounties',
    shareToken,
  });

  const reviewsTabUrl =
    reviewsTabUrlOverride ??
    (work.postType === 'REGISTERED_REPORT'
      ? undefined
      : buildWorkUrl({
          id: work.id,
          contentType: work.contentType,
          slug: work.slug,
          tab: 'reviews',
          shareToken,
        }));

  const { setInsightsOpen } = useWorkTab();

  const shareBlockReason = getPublicShareBlockReason(work);
  const canPublicShare = shareBlockReason === null;

  const shareAction = () => {
    if (!canPublicShare) return;

    const useAiPost = usesAiSharePost(work.contentType);
    showShareModal({
      url: `${globalThis.location.origin}${buildPublicSharePath(work)}`,
      docTitle: work.title,
      action: 'USER_SHARED_DOCUMENT',
      shouldShowConfetti: false,
      aiPostId: useAiPost ? work.id : undefined,
      previewImageUrl: useAiPost ? getWorkShareImageUrl(work) : undefined,
    });
  };

  const defaultEyebrow = foundationBounty ? (
    <WorkHeaderBountyEyebrow bountyDisplay={bountyDisplay} reviewsUrl={reviewsUrl} />
  ) : undefined;

  const badgesOverride = cover ? cover.badges : inline?.badges;
  // A header laid out by the page passes its badges in through `inline`.
  const baseEyebrow = badgesOverride === undefined ? defaultEyebrow : badgesOverride;
  // A cover's or an inline title's buttons sit quietly beside it, on every screen.
  const isQuiet = Boolean(cover || inline || renderHeader);

  // Papers, posts, and proposals carry their moderation state at the top level.
  // Grants are exempt (their post stays APPROVED; grant.status drives their own
  // eyebrow), so this badge never double-renders for them.
  let resolvedEyebrow = baseEyebrow;
  if (work.moderationStatus === 'PENDING') {
    resolvedEyebrow = (
      <div className="flex flex-wrap items-center gap-1.5">
        <PendingReviewBadge />
        {baseEyebrow}
      </div>
    );
  }

  const resolvedSubtitle =
    subtitleOverride !== undefined ? (
      subtitleOverride
    ) : (
      <WorkHeaderSubtitle work={work} metadata={metadata} reviewsUrl={reviewsTabUrl} />
    );

  // On a cover the buttons share one white chip, so they drop their own fill.
  const btnClass = cn(
    'p-2 flex items-center justify-center rounded-lg text-gray-600 transition-colors',
    isQuiet ? 'hover:bg-gray-100' : 'bg-gray-100 hover:bg-gray-200'
  );

  const shareButton = (
    <button
      onClick={shareAction}
      aria-disabled={!canPublicShare}
      className={cn(
        btnClass,
        !isQuiet && '!hidden lg:!flex',
        !canPublicShare && 'opacity-50 cursor-not-allowed'
      )}
      aria-label={shareBlockReason ?? 'Share'}
    >
      <Share className="h-5 w-5" />
    </button>
  );

  const actionBar = (
    <div className={cn('flex items-center', isQuiet ? 'gap-0.5' : 'gap-3')}>
      {!hideInsightsButton && (
        <button
          onClick={() => setInsightsOpen(true)}
          className={cn(btnClass, insightsInSidebar && 'lg:!hidden')}
          aria-label="Show insights"
        >
          <Lightbulb className="h-5 w-5" />
        </button>
      )}
      {/* A cover keeps Share in its chip on every screen; elsewhere phones find it in the menu. */}
      {canPublicShare ? (
        shareButton
      ) : (
        <Tooltip content={shareBlockReason} position="bottom" width="w-52" theme="dark">
          <span className={cn(!isQuiet && 'hidden lg:inline-flex')}>{shareButton}</span>
        </Tooltip>
      )}
      <BaseMenu
        align="start"
        trigger={
          <button className={btnClass} aria-label="More options">
            <MoreHorizontal className="h-5 w-5" />
          </button>
        }
      >
        {!isQuiet && (
          <div className="lg:hidden">
            <BaseMenuItem disabled={!canPublicShare} onSelect={shareAction}>
              <Share className="h-4 w-4 mr-2 shrink-0" />
              <span className="flex flex-col items-start">
                <span>Share</span>
                {shareBlockReason && (
                  <span className="text-xs text-gray-500 font-normal">{shareBlockReason}</span>
                )}
              </span>
            </BaseMenuItem>
          </div>
        )}
        {additionalMenuItems}
        {menuItems}
      </BaseMenu>
    </div>
  );

  const defaultTabs = <WorkTabs work={work} metadata={metadata} />;

  const resolvedTabs = tabsOverride !== undefined ? tabsOverride : defaultTabs;

  return (
    <>
      {renderHeader ? (
        renderHeader({ actions: actionBar, badges: resolvedEyebrow })
      ) : inline ? (
        <header className={cn('min-w-0', className)}>
          {/* Share and the menu end the line over the title, so the title takes
              the column's whole width. */}
          <div className="mb-2.5 flex items-center gap-3">
            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1.5">
              {inline.lead}
              {resolvedEyebrow}
            </div>
            <div className="-my-2 -mr-2 shrink-0">{actionBar}</div>
          </div>
          {preTitle && <div className="mb-2">{preTitle}</div>}
          <h1 className="text-pretty text-[32px] font-semibold leading-[1.1] tracking-tight text-gray-900 sm:text-[40px]">
            {work.title}
          </h1>
        </header>
      ) : cover ? (
        <WorkCover
          title={work.title}
          eyebrow={cover.eyebrow}
          eyebrowFace={cover.eyebrowFace}
          imageUrl={cover.imageUrl}
          zoomable={cover.zoomable}
          badges={resolvedEyebrow}
          actions={actionBar}
          preTitle={preTitle}
          className={className}
        />
      ) : (
        <HeroHeader
          title={work.title}
          eyebrow={resolvedEyebrow}
          preTitle={preTitle}
          subtitle={resolvedSubtitle}
          actions={actionBar}
          className={className}
          contentWidth={contentWidth}
        >
          <div className="mt-3 sm:mt-4">
            <div className="min-w-0">{resolvedTabs}</div>
          </div>
        </HeroHeader>
      )}

      <WorkHeaderModals
        work={work}
        isFlagModalOpen={isFlagModalOpen}
        onCloseFlagModal={() => setIsFlagModalOpen(false)}
        isTipModalOpen={isTipModalOpen}
        onCloseTipModal={() => setIsTipModalOpen(false)}
        onTipSuccess={(amount) => {
          toast.success(`Successfully tipped ${amount} RSC`);
          setIsTipModalOpen(false);
        }}
        showFundraiseActionModal={showFundraiseActionModal}
        onCloseFundraiseModal={closeFundraiseModal}
        onConfirmFundraise={confirmFundraiseAction}
        fundraiseModalConfig={fundraiseModalConfig}
        showReopenModal={showReopenModal}
        onCloseReopenModal={closeReopenModal}
        onConfirmReopen={confirmReopenFundraise}
        isReopeningFundraise={isReopeningFundraise}
        showCloseGrantModal={showCloseGrantModal}
        onCloseCloseGrantModal={closeCloseGrantModal}
        onConfirmCloseGrant={confirmCloseGrant}
        isClosingGrant={isClosingGrant}
        showInviteExpertsModal={showInviteExpertsModal}
        onCloseInviteExpertsModal={closeInviteExpertsModal}
        inviteExpertsGrantId={inviteExpertsGrantId}
        showRefundPoolModal={showRefundPoolModal}
        onCloseRefundPoolModal={closeRefundPoolModal}
        refundPoolId={refundPoolId}
      />
    </>
  );
}
