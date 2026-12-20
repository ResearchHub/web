'use client';

import { useState, useCallback, ReactNode } from 'react';
import {
  Edit,
  Flag,
  Octagon,
  CheckCircle,
  Download,
  Search,
  RotateCcw,
  UserRoundPlus,
  Undo2,
  FileDown,
} from 'lucide-react';
import { BaseMenuItem } from '@/components/ui/form/BaseMenu';
import { Work } from '@/types/work';
import { WorkMetadata } from '@/services/metadata.service';
import { useAuthenticatedAction } from '@/contexts/AuthModalContext';
import { useRouter } from 'next/navigation';
import { useCloseFundraise, useCompleteFundraise, useReopenFundraise } from '@/hooks/useFundraise';
import { GrantModerationService } from '@/services/grant-moderation.service';
import { FundingPoolService } from '@/services/funding-pool.service';
import { handleDownload } from '@/utils/download';
import { documentTarget, workspaceHref } from '@/components/AIMode/workspaceUrl';
import { FundraiseModalConfig } from './WorkHeaderModals';
import toast from 'react-hot-toast';

interface UseWorkHeaderMenuItemsOptions {
  work: Work;
  /** Only its fundraise is read, so pages without metadata can pass `{}`. */
  metadata: Pick<WorkMetadata, 'fundraising'>;
  permissions: {
    user: any;
    selectedOrg: any;
    isModerator: boolean;
    isHubEditor: boolean;
    isAuthor: boolean;
    canEdit: boolean;
  };
  onOpenFlagModal: () => void;
}

export function useWorkHeaderMenuItems({
  work,
  metadata,
  permissions,
  onOpenFlagModal,
}: UseWorkHeaderMenuItemsOptions) {
  const { executeAuthenticatedAction } = useAuthenticatedAction();
  const router = useRouter();

  const { selectedOrg, isModerator, isHubEditor, canEdit } = permissions;

  const [fundraiseAction, setFundraiseAction] = useState<'close' | 'complete' | 'reopen' | null>(
    null
  );
  const [isCloseGrantModalOpen, setIsCloseGrantModalOpen] = useState(false);
  const [isClosingGrant, setIsClosingGrant] = useState(false);
  const [isInviteExpertsModalOpen, setIsInviteExpertsModalOpen] = useState(false);
  const [isRefundPoolModalOpen, setIsRefundPoolModalOpen] = useState(false);

  const grant = work.grant;
  const canCloseGrant =
    isModerator &&
    work.contentType === 'funding_request' &&
    grant?.status === 'OPEN' &&
    !!grant?.id;
  // A pool can be refunded once its RFP is closed (or completed) and it still
  // holds money. A passed deadline doesn't count. The backend checks the same.
  const pool = grant?.fundingPool;
  const isGrantClosed = grant?.status === 'CLOSED' || grant?.status === 'COMPLETED';
  const canRefundPool =
    isModerator &&
    work.contentType === 'funding_request' &&
    isGrantClosed &&
    !!pool?.id &&
    (pool.amountHolding.rsc > 0 || pool.dafAmountHolding.usd > 0);
  const canDownloadDafRefunds =
    isModerator &&
    work.contentType === 'funding_request' &&
    !!pool?.id &&
    pool.status === 'CLOSED' &&
    pool.acceptsDaf;

  const downloadDafRefunds = useCallback(async () => {
    if (!pool?.id) return;
    try {
      const blob = await FundingPoolService.getDafRefundsCsv(pool.id);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `funding_pool_${pool.id}_daf_refunds.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      toast.error('Could not download the DAF refunds');
    }
  }, [pool?.id]);

  const canInviteExperts =
    work.contentType === 'funding_request' && grant?.status === 'OPEN' && !!grant?.id && canEdit;

  const confirmCloseGrant = useCallback(async () => {
    if (!grant?.id) return;
    setIsClosingGrant(true);
    try {
      await GrantModerationService.closeGrant(grant.id);
      toast.success('RFP closed');
      setIsCloseGrantModalOpen(false);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to close RFP');
    } finally {
      setIsClosingGrant(false);
    }
  }, [grant?.id, router]);

  const pdfFormat = work.formats?.find((format) => format.type === 'PDF');

  const handleEdit = useCallback(() => {
    if (selectedOrg && work.noteId) {
      router.push(workspaceHref(documentTarget(work.noteId)));
    } else {
      toast.error('Unable to edit');
    }
  }, [work.noteId, selectedOrg, router]);

  const [{ isLoading: isClosingFundraise }, closeFundraise] = useCloseFundraise();
  const [{ isLoading: isCompletingFundraise }, completeFundraise] = useCompleteFundraise();
  const [{ isLoading: isReopeningFundraise }, reopenFundraise] = useReopenFundraise();

  const confirmFundraiseAction = useCallback(async () => {
    if (!metadata.fundraising?.id) {
      toast.error('No fundraise found');
      return;
    }
    try {
      if (fundraiseAction === 'close') {
        await closeFundraise(metadata.fundraising.id);
        toast.success('Fundraise closed successfully');
      } else if (fundraiseAction === 'complete') {
        await completeFundraise(metadata.fundraising.id);
        toast.success('Fundraise completed successfully');
      }
      router.refresh();
    } catch (error: any) {
      toast.error(
        error instanceof Error
          ? error.message
          : `Failed to ${fundraiseAction} fundraise. Please try again.`
      );
    }
  }, [metadata.fundraising?.id, fundraiseAction, closeFundraise, completeFundraise, router]);

  const confirmReopenFundraise = useCallback(
    async (durationDays: number) => {
      if (!metadata.fundraising?.id) {
        toast.error('No fundraise found');
        return;
      }
      try {
        await reopenFundraise(metadata.fundraising.id, durationDays);
        toast.success('Fundraise reopened successfully');
        setFundraiseAction(null);
        router.refresh();
      } catch (error: any) {
        toast.error(
          error instanceof Error ? error.message : 'Failed to reopen fundraise. Please try again.'
        );
      }
    },
    [metadata.fundraising?.id, reopenFundraise, router]
  );

  const canReopenFundraise = (() => {
    const fundraise = metadata.fundraising;
    if (!fundraise) return false;
    if (fundraise.status === 'COMPLETED') return false;
    return fundraise.status === 'CLOSED' || fundraise.status === 'OPEN';
  })();

  const fundraiseModalConfig: FundraiseModalConfig = (() => {
    if (fundraiseAction === 'close')
      return {
        title: 'Close fundraise & refund contributors',
        message:
          'Are you sure you want to close this fundraise? This will immediately refund all contributions to contributors and close the fundraise permanently. This action cannot be undone.',
        confirmText: 'Close fundraise & refund contributors',
        confirmButtonClass: 'bg-red-600 hover:bg-red-700',
        isLoading: isClosingFundraise,
      };
    if (fundraiseAction === 'complete')
      return {
        title: 'Complete fundraise',
        message:
          'Are you sure you want to complete this fundraise? This will distribute the funds to the researcher. This action cannot be undone.',
        confirmText: 'Complete fundraise',
        confirmButtonClass: 'bg-green-600 hover:bg-green-700',
        isLoading: isCompletingFundraise,
      };
    return { title: '', message: '', confirmText: '', confirmButtonClass: '', isLoading: false };
  })();

  const menuItems: ReactNode = (
    <>
      {canEdit && (
        <BaseMenuItem onSelect={handleEdit}>
          <Edit className="h-4 w-4 mr-2" />
          <span>Edit</span>
        </BaseMenuItem>
      )}
      {canInviteExperts && (
        <BaseMenuItem
          onSelect={() =>
            executeAuthenticatedAction(() => {
              setIsInviteExpertsModalOpen(true);
            })
          }
        >
          <UserRoundPlus className="h-4 w-4 mr-2" />
          <span>Invite experts</span>
        </BaseMenuItem>
      )}
      {canCloseGrant && (
        <BaseMenuItem
          disabled={isClosingGrant}
          onSelect={() =>
            executeAuthenticatedAction(() => {
              setIsCloseGrantModalOpen(true);
            })
          }
        >
          <Octagon className="h-4 w-4 mr-2" />
          <span>Close RFP</span>
        </BaseMenuItem>
      )}
      {canRefundPool && (
        <BaseMenuItem
          onSelect={() =>
            executeAuthenticatedAction(() => {
              setIsRefundPoolModalOpen(true);
            })
          }
        >
          <Undo2 className="h-4 w-4 mr-2" />
          <span>Refund pool contributors</span>
        </BaseMenuItem>
      )}
      {canDownloadDafRefunds && (
        <BaseMenuItem onSelect={downloadDafRefunds}>
          <FileDown className="h-4 w-4 mr-2" />
          <span>Download DAF refunds</span>
        </BaseMenuItem>
      )}
      {isModerator && work.contentType === 'preregistration' && metadata.fundraising?.id && (
        <>
          <BaseMenuItem
            disabled={isClosingFundraise}
            onSelect={() =>
              executeAuthenticatedAction(() => {
                setFundraiseAction('close');
              })
            }
          >
            <Octagon className="h-4 w-4 mr-2" />
            <span>Close fundraise & refund</span>
          </BaseMenuItem>
          <BaseMenuItem
            disabled={isCompletingFundraise}
            onSelect={() =>
              executeAuthenticatedAction(() => {
                setFundraiseAction('complete');
              })
            }
          >
            <CheckCircle className="h-4 w-4 mr-2" />
            <span>Complete fundraise</span>
          </BaseMenuItem>
          {canReopenFundraise && (
            <BaseMenuItem
              disabled={isReopeningFundraise}
              onSelect={() =>
                executeAuthenticatedAction(() => {
                  setFundraiseAction('reopen');
                })
              }
            >
              <RotateCcw className="h-4 w-4 mr-2" />
              <span>Reopen/Extend fundraise</span>
            </BaseMenuItem>
          )}
        </>
      )}
      {pdfFormat && (
        <BaseMenuItem onSelect={() => handleDownload(pdfFormat.url, 'document.pdf')}>
          <Download className="h-4 w-4 mr-2" />
          <span>Download PDF</span>
        </BaseMenuItem>
      )}
      {(isModerator || isHubEditor) && work.unifiedDocumentId != null && (
        <BaseMenuItem
          onSelect={() =>
            router.push(`/expert-finder/library/new?unifiedDocumentId=${work.unifiedDocumentId}`)
          }
        >
          <Search className="h-4 w-4 mr-2" />
          <span>Find experts</span>
        </BaseMenuItem>
      )}
      <BaseMenuItem onSelect={() => executeAuthenticatedAction(onOpenFlagModal)}>
        <Flag className="h-4 w-4 mr-2" />
        <span>Flag Content</span>
      </BaseMenuItem>
    </>
  );

  return {
    menuItems,
    showFundraiseActionModal: fundraiseAction === 'close' || fundraiseAction === 'complete',
    closeFundraiseModal: () => setFundraiseAction(null),
    confirmFundraiseAction,
    fundraiseModalConfig,
    showReopenModal: fundraiseAction === 'reopen',
    closeReopenModal: () => setFundraiseAction(null),
    confirmReopenFundraise,
    isReopeningFundraise,
    showCloseGrantModal: isCloseGrantModalOpen,
    closeCloseGrantModal: () => setIsCloseGrantModalOpen(false),
    confirmCloseGrant,
    isClosingGrant,
    showInviteExpertsModal: isInviteExpertsModalOpen,
    closeInviteExpertsModal: () => setIsInviteExpertsModalOpen(false),
    inviteExpertsGrantId: grant?.id,
    showRefundPoolModal: isRefundPoolModalOpen,
    closeRefundPoolModal: () => setIsRefundPoolModalOpen(false),
    refundPoolId: canRefundPool ? pool?.id : undefined,
  };
}
