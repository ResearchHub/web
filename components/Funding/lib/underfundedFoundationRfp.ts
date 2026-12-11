import { isFoundationUser } from '@/components/Bounty/lib/bountyUtil';
import { FOUNDATION_ORGANIZATION_NAME, FOUNDATION_RFP_MIN_USD } from '@/config/constants';
import type { FeedEntry, FeedGrantContent } from '@/types/feed';
import { getGrantBadgeAmount } from '@/types/grant';

/**
 * The Foundation opens many placeholder RFPs; listings only show the ones
 * that carry real money (grant amount plus whatever its pool has raised).
 */
export function isUnderfundedFoundationRfp(entry: FeedEntry): boolean {
  if (entry.contentType !== 'GRANT') return false;
  const { grant } = entry.content as FeedGrantContent;
  if (!grant || grant.fundingPool?.donateGg?.live) return false;

  const isFoundation =
    grant.organization?.trim() === FOUNDATION_ORGANIZATION_NAME ||
    isFoundationUser(grant.createdBy?.user?.id);
  return isFoundation && getGrantBadgeAmount(grant).usd < FOUNDATION_RFP_MIN_USD;
}
