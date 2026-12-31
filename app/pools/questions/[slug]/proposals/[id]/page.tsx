import { ProposalPage } from '@/components/TopicPools/ProposalPage';

export default async function Page({
  params,
}: {
  readonly params: Promise<{ slug: string; id: string }>;
}) {
  const { slug, id } = await params;
  return <ProposalPage slug={slug} proposalId={Number(id)} />;
}
