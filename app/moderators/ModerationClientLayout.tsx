'use client';

import { ReactNode, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { PageLayout } from '../layouts/PageLayout';
import { ModerationSidebar, ModerationMenu } from '@/components/Moderators/ModerationSidebar';
import { useUser } from '@/contexts/UserContext';
import { LoadingSkeleton } from '../layouts/components/LoadingSkeleton';

interface ModerationClientLayoutProps {
  readonly children: ReactNode;
}

export default function ModerationClientLayout({ children }: ModerationClientLayoutProps) {
  const { user, isLoading } = useUser();
  const router = useRouter();

  const isModerator = !!user?.isModerator;

  useEffect(() => {
    if (!isLoading && !isModerator) {
      router.push('/');
    }
  }, [isLoading, isModerator, router]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-white">
        <LoadingSkeleton />
      </div>
    );
  }

  if (!isModerator) {
    return null;
  }

  return (
    // The moderation pages down the right sidebar, as before the one top bar;
    // where there is no sidebar, a dropdown over the page instead.
    <PageLayout rightSidebar={<ModerationSidebar />}>
      <div className="w-full lg:!hidden">
        <ModerationMenu />
      </div>
      <div className="w-full">{children}</div>
    </PageLayout>
  );
}
