'use client';

import { Plus } from 'lucide-react';
import { BaseMenu, PHONE_CARD } from '@/components/ui/form/BaseMenu';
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
 * workspace for that side of the money. On phones it opens like Explore and
 * the avatar menu: a grey panel over the dimmed page, its rows in a white card.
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
      phonePanel
      className="tablet:!w-[320px] tablet:!p-1"
    >
      <div className={PHONE_CARD}>
        <PublishMenuItems />
      </div>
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
