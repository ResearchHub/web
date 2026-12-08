'use client';

import { ReactNode, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { PageLayout } from '../layouts/PageLayout';
import { ModerationMenu } from '@/components/Moderators/ModerationMenu';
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
    <PageLayout>
      <ModerationMenu />
      {children}
    </PageLayout>
  );
}
