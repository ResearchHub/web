import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PostService } from '@/services/post.service';
import { getWorkMetadata } from '@/lib/metadata-helpers';
import { GrantContentSwitcher } from '@/components/Funding/GrantContentSwitcher';
import { notFoundOrThrow } from '@/utils/navigation';

interface Props {
  params: Promise<{
    id: string;
    slug: string;
  }>;
}

async function getGrant(id: string) {
  if (!id.match(/^\d+$/)) {
    notFound();
  }
  try {
    return await PostService.get(id);
  } catch (error) {
    notFoundOrThrow(error);
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id, slug } = await params;
  const grant = await getGrant(id);
  return getWorkMetadata({
    work: grant,
    url: `/rfp/${id}/${slug}`,
  });
}

export default async function GrantSlugPage({ params }: Props) {
  const { id } = await params;
  const work = await getGrant(id);

  return (
    <GrantContentSwitcher
      content={work.previewContent}
      showProposalFilters={Boolean(work.grant?.description)}
    />
  );
}
