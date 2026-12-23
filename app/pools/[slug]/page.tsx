import { PoolPage } from '@/components/TopicPools/PoolPage';

export default async function Page({ params }: { readonly params: Promise<{ slug: string }> }) {
  return <PoolPage slug={(await params).slug} />;
}
