'use client';

import { useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { BadgeCheck } from 'lucide-react';
import { ContributeToFundraiseModal } from '@/components/modals/ContributeToFundraiseModal';
import { WorkCoverCard } from '@/components/work/WorkCoverCard';
import { useFundPanelState } from '@/components/Funding/FundPanelContext';
import { isAwardMechanism } from '@/components/Funding/lib/fundingMechanism';
import { handOffRfp } from '@/components/AIMode/rfpHandoff';
import type { RfpGuide } from '@/components/AIMode/rfpGuide';
import { newDraftTarget, workspaceHref } from '@/components/AIMode/workspaceUrl';
import AnalyticsService, { LogEvent } from '@/services/analytics.service';
import { isGrantActive, type FundingPool, type Grant } from '@/types/grant';
import { OrchActionsContext } from '@/app/consciousness/components/OrchActions';

/**
 * An RFP landing page's two actions: starting a proposal and adding to the
 * RFP's pool. The context is the one /consciousness and /audit use, so a
 * button written for any of these pages works on all of them.
 */
export function useRfpActions() {
  const ctx = useContext(OrchActionsContext);
  if (!ctx) throw new Error('RFP landing page buttons need an actions provider');
  return ctx;
}

/**
 * Both actions before any RFP is loaded: each only says the call opens soon.
 * A page's shell mounts this; `LiveRfpActions` then replaces both with the
 * real flows once the page has its RFP.
 */
export function PendingRfpActions({
  toastId,
  applySoon = 'Proposals open soon.',
  fundSoon = 'Funding opens soon.',
  children,
}: {
  toastId: string;
  applySoon?: string;
  fundSoon?: string;
  children: ReactNode;
}) {
  const value = useMemo(
    () => ({
      submitProposal: () => {
        toast(applySoon, { id: toastId });
      },
      addToPool: () => {
        toast(fundSoon, { id: toastId });
      },
    }),
    [applySoon, fundSoon, toastId]
  );
  return <OrchActionsContext.Provider value={value}>{children}</OrchActionsContext.Provider>;
}

/**
 * The contribute panel's own words on a page that takes contributions. Plain
 * strings, so a server page can pass them.
 */
export interface FundPanelCopy {
  headerTitle: string;
  /** `{amount}` is replaced with what was given: "You put {amount} toward the research". */
  successTitle: string;
  successText: string;
  /** A line under the RFP's cover, for a pool whose contributions can be deducted. */
  taxLine?: string;
}

/**
 * A landing page's buttons wired to its RFP, as the RFP's own page wires
 * them: starting a proposal hands the RFP and the page's guide to the AI
 * workspace and opens it; adding to the pool opens the contribute panel on
 * the grant's funding pool, and the page refreshes once a contribution
 * lands. A pending or closed RFP says so instead. `page` names the landing
 * page in the funnel's events (`rfp_submit_proposal_clicked`,
 * `rfp_fund_clicked`).
 */
export function LiveRfpActions({
  page,
  grant,
  title,
  imageUrl,
  guide,
  fund,
  children,
}: {
  page: string;
  grant: Grant;
  title: string;
  imageUrl: string | null;
  /** What a proposal should cover, shown beside the workspace's chat. */
  guide: RfpGuide;
  /** Omit on a page with no button that adds to the pool. */
  fund?: FundPanelCopy;
  children: ReactNode;
}) {
  const router = useRouter();
  const [pool, setPool] = useState<FundingPool | null>(grant.fundingPool ?? null);
  useEffect(() => setPool(grant.fundingPool ?? null), [grant.fundingPool]);

  const toastId = `${page}-action`;
  const isActive = isGrantActive(grant);
  const canFund = isActive && pool?.status === 'OPEN' && fund != null;
  const { isFundPanelOpen, resume, openFundPanel, closeFundPanel } = useFundPanelState(canFund);
  const notOpen =
    grant.status === 'PENDING' ? 'This call opens once it is approved.' : 'This call is closed.';
  const grantId = String(grant.id);
  const organization = grant.organization?.trim() || grant.createdBy?.authorProfile?.fullName || '';

  const submitProposal = useCallback(() => {
    AnalyticsService.logEvent(LogEvent.RFP_SUBMIT_PROPOSAL_CLICKED, {
      page,
      grant_id: grantId,
      open: isActive,
    });
    if (!isActive) {
      toast(notOpen, { id: toastId });
      return;
    }
    handOffRfp(
      {
        id: grantId,
        shortTitle: grant.shortTitle || title,
        imageUrl: imageUrl ?? '',
        fundingAmount: grant.amount.usd ?? 0,
        organization,
        applicationVisibility: grant.applicationVisibility,
        fundingMechanism: grant.fundingMechanism ?? 'FUNDING',
      },
      guide
    );
    router.push(workspaceHref(newDraftTarget('need_funding', grantId)));
  }, [
    page,
    isActive,
    notOpen,
    toastId,
    grant,
    grantId,
    title,
    imageUrl,
    organization,
    guide,
    router,
  ]);

  const addToPool = useCallback(() => {
    void AnalyticsService.logEvent(LogEvent.RFP_FUND_CLICKED, {
      page,
      grant_id: grantId,
      open: canFund,
    });
    if (!canFund) {
      toast(isActive ? 'This call is not taking contributions.' : notOpen, { id: toastId });
      return;
    }
    openFundPanel();
  }, [page, isActive, canFund, notOpen, toastId, grantId, openFundPanel]);

  const handleContributeSuccess = useCallback(
    (updatedPool?: FundingPool) => {
      if (updatedPool) setPool(updatedPool);
      router.refresh();
    },
    [router]
  );

  const value = useMemo(() => ({ submitProposal, addToPool }), [submitProposal, addToPool]);

  return (
    <OrchActionsContext.Provider value={value}>
      {children}
      {pool && fund && (
        <ContributeToFundraiseModal
          mode="fundingPool"
          isOpen={isFundPanelOpen}
          resume={resume}
          onClose={closeFundPanel}
          onContributeSuccess={handleContributeSuccess}
          fundingPool={pool}
          proposalTitle={title}
          variant="panel"
          headerTitle={fund.headerTitle}
          successTitle={(amount) => fund.successTitle.replace('{amount}', amount)}
          successMessage="Thank you. Your contribution is in."
          topContent={
            <div className="space-y-3">
              <WorkCoverCard title={title} eyebrow="RFP" imageUrl={imageUrl ?? undefined} />
              {fund.taxLine && (
                <p className="flex items-center gap-1.5 text-[13px] leading-snug text-gray-600">
                  <BadgeCheck aria-hidden className="h-4 w-4 shrink-0 text-primary-600" />
                  {fund.taxLine}
                </p>
              )}
            </div>
          }
          isAward={isAwardMechanism(grant.fundingMechanism)}
          successText={fund.successText}
        />
      )}
    </OrchActionsContext.Provider>
  );
}
