import { Suspense } from 'react';
import { AskPage } from '@/components/TopicPools/AskPage';

export default function Page() {
  return (
    <Suspense>
      <AskPage />
    </Suspense>
  );
}
