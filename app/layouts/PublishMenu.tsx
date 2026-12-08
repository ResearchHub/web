'use client';

import { ChevronDown, Plus } from 'lucide-react';
import { BaseMenu } from '@/components/ui/form/BaseMenu';
import { useAuthenticatedAction } from '@/contexts/AuthModalContext';
import {
  FundingDraftMenuItems,
  type FundingDraftOption,
} from '@/components/Funding/fundingDraftOptions';
import { useFundingDrafting } from '@/components/Funding/useFundingDrafting';

/**
 * The top bar's Publish button: a Request for Proposal or a Proposal, either
 * of which leads straight to a new draft in the workspace for that side of
 * the money. On a phone the ☰ menu offers the same (see PublishMenuItems).
 */
export function PublishMenu() {
  return (
    <BaseMenu
      trigger={
        <button
          type="button"
          className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-gray-200 bg-white px-3 text-sm font-medium text-gray-700 transition-colors hover:border-gray-300 hover:bg-gray-50 data-[state=open]:bg-gray-50"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Publish
          <ChevronDown className="h-3.5 w-3.5 text-gray-500" aria-hidden="true" />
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
