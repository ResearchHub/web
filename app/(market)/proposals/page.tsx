import { Metadata } from 'next';
import { ProposalsPage } from '@/components/Home/proposals/ProposalsPage';
import { INCLUDE_PRIVATE_PARAM, isTrueParam } from '@/components/Funding/lib/adminFeedParams';
import { buildOpenGraphMetadata } from '@/lib/metadata';

export const metadata: Metadata = buildOpenGraphMetadata({
  title: 'Proposals',
  description: 'Propose research, get reviewed, receive funding.',
  url: '/proposals',
});

/**
 * Every proposal raising money, then the funded ones, where the homepage's
 * See all proposals leads (ProposalsPage). Off the site's menus. The switch
 * a moderator sets in the shield menu is read here, from the URL.
 */
export default async function AllProposalsPage({
  searchParams,
}: {
  readonly searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const includePrivate = isTrueParam((await searchParams)[INCLUDE_PRIVATE_PARAM]);
  return <ProposalsPage includePrivate={includePrivate} />;
}
