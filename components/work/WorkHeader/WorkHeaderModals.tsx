'use client';

import { Work } from '@/types/work';
import { FlagContentModal } from '@/components/modals/FlagContentModal';
import { ConfirmModal } from '@/components/modals/ConfirmModal';
import { TipContentModal } from '@/components/modals/TipContentModal';
import { ReopenFundraiseModal } from '@/components/modals/ReopenFundraiseModal';
import { InviteExpertsModal } from '@/components/modals/InviteExpertsModal';
import { RefundFundingPoolModal } from '@/components/modals/RefundFundingPoolModal';
import { ID } from '@/types/root';

export interface FundraiseModalConfig {
  title: string;
  message: string;
  confirmText: string;
  confirmButtonClass: string;
  isLoading: boolean;
}

export interface WorkHeaderModalsProps {
  work: Work;
  isFlagModalOpen: boolean;
  onCloseFlagModal: () => void;
  isTipModalOpen: boolean;
  onCloseTipModal: () => void;
  onTipSuccess: (amount: number) => void;
  showFundraiseActionModal: boolean;
  onCloseFundraiseModal: () => void;
  onConfirmFundraise: () => void;
  fundraiseModalConfig: FundraiseModalConfig;
  showReopenModal?: boolean;
  onCloseReopenModal?: () => void;
  onConfirmReopen?: (durationDays: number) => void;
  isReopeningFundraise?: boolean;
  showCloseGrantModal?: boolean;
  onCloseCloseGrantModal?: () => void;
  onConfirmCloseGrant?: () => void;
  isClosingGrant?: boolean;
  showInviteExpertsModal?: boolean;
  onCloseInviteExpertsModal?: () => void;
  inviteExpertsGrantId?: ID;
  showRefundPoolModal?: boolean;
  onCloseRefundPoolModal?: () => void;
  refundPoolId?: ID;
}

export function WorkHeaderModals({
  work,
  isFlagModalOpen,
  onCloseFlagModal,
  isTipModalOpen,
  onCloseTipModal,
  onTipSuccess,
  showFundraiseActionModal,
  onCloseFundraiseModal,
  onConfirmFundraise,
  fundraiseModalConfig,
  showReopenModal = false,
  onCloseReopenModal,
  onConfirmReopen,
  isReopeningFundraise = false,
  showCloseGrantModal = false,
  onCloseCloseGrantModal,
  onConfirmCloseGrant,
  isClosingGrant = false,
  showInviteExpertsModal = false,
  onCloseInviteExpertsModal,
  inviteExpertsGrantId,
  showRefundPoolModal = false,
  onCloseRefundPoolModal,
  refundPoolId,
}: WorkHeaderModalsProps) {
  return (
    <>
      <FlagContentModal
        isOpen={isFlagModalOpen}
        onClose={onCloseFlagModal}
        documentId={work.id.toString()}
        workType={work.contentType}
      />
      <TipContentModal
        isOpen={isTipModalOpen}
        onClose={onCloseTipModal}
        contentId={work.id}
        feedContentType={work.contentType === 'paper' ? 'PAPER' : 'POST'}
        onTipSuccess={onTipSuccess}
      />
      <ConfirmModal
        isOpen={showFundraiseActionModal}
        onClose={onCloseFundraiseModal}
        onConfirm={onConfirmFundraise}
        title={fundraiseModalConfig.title}
        message={fundraiseModalConfig.message}
        confirmText={fundraiseModalConfig.confirmText}
        cancelText="Cancel"
        confirmButtonClass={fundraiseModalConfig.confirmButtonClass}
        cancelButtonClass="bg-white text-gray-700 border border-gray-300 hover:bg-gray-50"
      />
      {onCloseReopenModal && onConfirmReopen && (
        <ReopenFundraiseModal
          isOpen={showReopenModal}
          onClose={onCloseReopenModal}
          onConfirm={onConfirmReopen}
          isLoading={isReopeningFundraise}
        />
      )}
      {onCloseCloseGrantModal && onConfirmCloseGrant && (
        <ConfirmModal
          isOpen={showCloseGrantModal}
          onClose={onCloseCloseGrantModal}
          onConfirm={onConfirmCloseGrant}
          title="Close RFP"
          message="Are you sure you want to close this RFP? It will stop accepting new proposals."
          confirmText={isClosingGrant ? 'Closing...' : 'Close RFP'}
          cancelText="Cancel"
          confirmButtonClass="bg-red-600 hover:bg-red-700"
          cancelButtonClass="bg-white text-gray-700 border border-gray-300 hover:bg-gray-50"
        />
      )}
      {inviteExpertsGrantId && onCloseInviteExpertsModal && (
        <InviteExpertsModal
          isOpen={showInviteExpertsModal}
          onClose={onCloseInviteExpertsModal}
          grantId={inviteExpertsGrantId}
        />
      )}
      {refundPoolId && onCloseRefundPoolModal && (
        <RefundFundingPoolModal
          isOpen={showRefundPoolModal}
          onClose={onCloseRefundPoolModal}
          poolId={refundPoolId}
        />
      )}
    </>
  );
}
