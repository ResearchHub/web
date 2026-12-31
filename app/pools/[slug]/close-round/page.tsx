import { CloseRoundPage } from '@/components/TopicPools/CloseRoundPage';

export default async function Page({ params }: { readonly params: Promise<{ slug: string }> }) {
  return <CloseRoundPage slug={(await params).slug} />;
}
