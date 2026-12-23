import { Suspense } from 'react';
import { QuestionPage } from '@/components/TopicPools/QuestionPage';

export default async function Page({ params }: { readonly params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return (
    <Suspense>
      <QuestionPage slug={slug} />
    </Suspense>
  );
}
