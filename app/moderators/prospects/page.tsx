import { Suspense } from 'react';
import { ProspectsContent } from '@/components/Moderators/Prospects/ProspectsContent';

export default function ProspectsModerationPage() {
  // The content reads its filters from the URL, which needs a Suspense boundary.
  return (
    <Suspense>
      <ProspectsContent />
    </Suspense>
  );
}
