'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { FileText, MoreHorizontal } from 'lucide-react';
import { BaseMenu, BaseMenuItem } from '@/components/ui/form/BaseMenu';
import { useWorkPermissions } from '@/components/work/WorkHeader/WorkHeaderHooks';
import { useWorkHeaderMenuItems } from '@/components/work/WorkHeader/useWorkHeaderMenu';
import { WorkHeaderModals } from '@/components/work/WorkHeader/WorkHeaderModals';
import type { Work } from '@/types/work';
import { cn } from '@/utils/styles';

/**
 * A landing page's three-dot menu, the RFP page's own "More" menu, since
 * that page redirects to the landing page. It shows to the people who may
 * edit the RFP (`useWorkPermissions`: its authors, its grant's contacts, hub
 * editors and moderators), with the same items and modals as the RFP page
 * (edit, invite experts, close the RFP, find experts, ...), plus a link to
 * the RFP page itself. Everyone else sees nothing, or with
 * `forEveryone` just that link. `className` sets the
 * trigger's colours to the page's own.
 */
export function AdminMenu({
  work,
  rfpHref,
  className,
  forEveryone = false,
}: {
  /** The RFP post, trimmed by `menuWork`. */
  work: Work | null;
  rfpHref: string | null;
  className?: string;
  /** Everyone gets the menu, with only the link to the RFP page unless they may edit. */
  forEveryone?: boolean;
}) {
  if (!work) return null;
  return <Menu work={work} rfpHref={rfpHref} className={className} forEveryone={forEveryone} />;
}

function Menu({
  work,
  rfpHref,
  className,
  forEveryone = false,
}: {
  work: Work;
  rfpHref: string | null;
  className?: string;
  /** Everyone gets the menu, with only the link to the RFP page unless they may edit. */
  forEveryone?: boolean;
}) {
  const router = useRouter();
  const [isFlagModalOpen, setIsFlagModalOpen] = useState(false);
  const permissions = useWorkPermissions(work);
  const menu = useWorkHeaderMenuItems({
    work,
    metadata: {},
    permissions,
    onOpenFlagModal: () => setIsFlagModalOpen(true),
  });

  if (!permissions.canEdit && !(forEveryone && rfpHref)) return null;

  return (
    <>
      <BaseMenu
        align="end"
        trigger={
          <button
            type="button"
            aria-label="More options"
            className={cn(
              'flex h-10 w-10 items-center justify-center rounded-full transition-colors',
              className
            )}
          >
            <MoreHorizontal aria-hidden className="h-5 w-5" />
          </button>
        }
      >
        {permissions.canEdit && menu.menuItems}
        {rfpHref && (
          <BaseMenuItem onSelect={() => router.push(rfpHref)}>
            <FileText className="mr-2 h-4 w-4" />
            <span>{forEveryone ? 'View RFP page' : 'Open the RFP page'}</span>
          </BaseMenuItem>
        )}
      </BaseMenu>
      <WorkHeaderModals
        work={work}
        isFlagModalOpen={isFlagModalOpen}
        onCloseFlagModal={() => setIsFlagModalOpen(false)}
        isTipModalOpen={false}
        onCloseTipModal={() => {}}
        onTipSuccess={() => {}}
        showFundraiseActionModal={menu.showFundraiseActionModal}
        onCloseFundraiseModal={menu.closeFundraiseModal}
        onConfirmFundraise={menu.confirmFundraiseAction}
        fundraiseModalConfig={menu.fundraiseModalConfig}
        showCloseGrantModal={menu.showCloseGrantModal}
        onCloseCloseGrantModal={menu.closeCloseGrantModal}
        onConfirmCloseGrant={menu.confirmCloseGrant}
        isClosingGrant={menu.isClosingGrant}
        showInviteExpertsModal={menu.showInviteExpertsModal}
        onCloseInviteExpertsModal={menu.closeInviteExpertsModal}
        inviteExpertsGrantId={menu.inviteExpertsGrantId}
        showRefundPoolModal={menu.showRefundPoolModal}
        onCloseRefundPoolModal={menu.closeRefundPoolModal}
        refundPoolId={menu.refundPoolId}
      />
    </>
  );
}
