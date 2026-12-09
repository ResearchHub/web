'use client';

import { Plus } from 'lucide-react';
import { BaseMenu } from '@/components/ui/form/BaseMenu';
import { useAuthenticatedAction } from '@/contexts/AuthModalContext';
import {
  FundingDraftMenuItems,
  type FundingDraftOption,
} from '@/components/Funding/fundingDraftOptions';
import { useFundingDrafting } from '@/components/Funding/useFundingDrafting';
import { cn } from '@/utils/styles';
import { BAR_ICON_BUTTON } from './topnav/TopNavIcons';

/**
 * The top bar's + beside its other icons, to publish: a Request for Proposal
 * or a Proposal, either of which leads straight to a new draft in the
 * workspace for that side of the money. The ☰ menu offers the same (see
 * PublishMenuItems).
 */
export function PublishMenu() {
  return (
    <BaseMenu
      trigger={
        <button
          type="button"
          aria-label="Publish"
          title="Publish"
          className={cn(BAR_ICON_BUTTON, 'data-[state=open]:bg-gray-100')}
        >
          <Plus className="h-[22px] w-[22px]" aria-hidden="true" />
        </button>
      }
      align="end"
      sideOffset={6}
      className="w-[320px] p-1 rounded-xl"
    >
      <PublishMenuItems />
    </BaseMenu>
  );
}

/** What Publish offers, as items of any `BaseMenu`. */
export function PublishMenuItems() {
  const { executeAuthenticatedAction } = useAuthenticatedAction();
  const { startNew } = useFundingDrafting();

  const handleMenuItemClick = (item: FundingDraftOption) => {
    executeAuthenticatedAction(() => startNew(item.intent));
  };

  return <FundingDraftMenuItems onSelect={handleMenuItemClick} />;
}
