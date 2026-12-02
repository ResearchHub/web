'use client';

import { useEffect, useMemo } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Trophy } from 'lucide-react';
import { FeedContent } from '@/components/Feed/FeedContent';
import { GrantSortAndFilters } from '@/components/Funding/GrantSortAndFilters';
import { isAwardMechanism } from '@/components/Funding/lib/fundingMechanism';
import { Tabs } from '@/components/ui/Tabs';
import { isFoundationUser } from '@/components/Bounty/lib/bountyUtil';
import { FOUNDATION_ORGANIZATION_NAME, FOUNDATION_RFP_MIN_USD } from '@/config/constants';
import {
  SHOW_ALL_RFPS_PARAM,
  isTrueParam,
} from '@/components/Funding/IncludePrivateProposalsControl';
import { useGrantFeed } from '@/contexts/GrantFeedContext';
import { useUser } from '@/contexts/UserContext';
import { isHubEditorOrModerator } from '@/utils/permissions';
import type { FeedEntry, FeedGrantContent } from '@/types/feed';
import { getGrantBadgeAmount } from '@/types/grant';

/**
 * The Foundation opens many placeholder RFPs; only show the ones that carry real
 * money (grant amount plus whatever its pool has raised).
 */
function isUnderfundedFoundationRfp(entry: FeedEntry): boolean {
  if (entry.contentType !== 'GRANT') return false;
  const { grant } = entry.content as FeedGrantContent;
  if (!grant) return false;

  const isFoundation =
    grant.organization?.trim() === FOUNDATION_ORGANIZATION_NAME ||
    isFoundationUser(grant.createdBy?.user?.id);
  return isFoundation && getGrantBadgeAmount(grant).usd < FOUNDATION_RFP_MIN_USD;
}

/** The RFP list's filter, kept in the URL so it survives going to an RFP and back. */
const FUNDING_TYPE_PARAM = 'type';
const FUNDING_TYPE_TABS = [
  { id: 'all', label: 'All' },
  { id: 'standard', label: 'Standard' },
  { id: 'prize', label: 'Prizes', icon: Trophy },
];

function isPrizeRfp(entry: FeedEntry): boolean {
  return isAwardMechanism((entry.content as FeedGrantContent).grant?.fundingMechanism);
}

export function FundGrantsPageContent() {
  const router = useRouter();
  const pathname = usePathname();
  const {
    entries,
    isLoading,
    isLoadingMore,
    hasMore,
    page,
    loadMore,
    sortBy,
    setSortBy,
    activate,
    restoredScrollPosition,
    lastClickedEntryId,
    restorationTab,
  } = useGrantFeed();

  useEffect(() => {
    activate();
  }, [activate]);

  const persistedFilters = useMemo(() => ({ sortBy }), [sortBy]);
  const { user } = useUser();
  const searchParams = useSearchParams();
  // Admins can reveal everything from the shield menu on the RFPs tab.
  const showAllRfps =
    isHubEditorOrModerator(user) && isTrueParam(searchParams.get(SHOW_ALL_RFPS_PARAM));
  const visibleEntries = useMemo(
    () => (showAllRfps ? entries : entries.filter((entry) => !isUnderfundedFoundationRfp(entry))),
    [entries, showAllRfps]
  );
  const fundingType = searchParams.get(FUNDING_TYPE_PARAM) ?? 'all';
  const shownEntries =
    fundingType === 'all'
      ? visibleEntries
      : visibleEntries.filter((entry) => isPrizeRfp(entry) === (fundingType === 'prize'));

  const showFundingType = (type: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (type === 'all') {
      params.delete(FUNDING_TYPE_PARAM);
    } else {
      params.set(FUNDING_TYPE_PARAM, type);
    }
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };

  return (
    <FeedContent
      entries={shownEntries}
      isLoading={isLoading}
      isLoadingMore={isLoadingMore}
      hasMore={hasMore}
      loadMore={loadMore}
      filters={
        <Tabs
          variant="pill"
          tabs={FUNDING_TYPE_TABS}
          activeTab={fundingType}
          onTabChange={showFundingType}
          rightContent={<GrantSortAndFilters sortBy={sortBy} onSortChange={setSortBy} />}
        />
      }
      skeletonVariant="grant"
      showGrantHeaders={false}
      showPostHeaders={false}
      showFundraiseHeaders={false}
      activeTab={restorationTab}
      restoredScrollPosition={restoredScrollPosition}
      page={page}
      lastClickedEntryId={lastClickedEntryId ?? undefined}
      persistedFilters={persistedFilters}
      noEntriesElement={
        <div className="py-12 text-center">
          <p className="text-gray-400 text-sm">No open awards right now</p>
        </div>
      }
    />
  );
}
