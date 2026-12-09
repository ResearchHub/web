'use client';

import { ReactNode, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { PageLayout } from '../layouts/PageLayout';
import { ExpertFinderMenu } from '@/components/ExpertFinder/ExpertFinderMenu';
import { ExpertFinderMenuSkeleton } from '@/components/ExpertFinder/ExpertFinderMenuSkeleton';
import { useUser } from '@/contexts/UserContext';

interface ExpertFinderClientLayoutProps {
  readonly children: ReactNode;
}

export default function ExpertFinderClientLayout({ children }: ExpertFinderClientLayoutProps) {
  const { user, isLoading } = useUser();
  const router = useRouter();
  const isModerator = !!user?.isModerator;
  const isHubEditor = !!user?.authorProfile?.isHubEditor;
  const canAccessExpertFinder = isModerator || isHubEditor;

  useEffect(() => {
    if (!isLoading && !canAccessExpertFinder) {
      router.push('/');
    }
  }, [isLoading, canAccessExpertFinder, router]);

  if (isLoading) {
    return (
      <PageLayout>
        <ExpertFinderMenuSkeleton />
        <div className="w-full max-w-5xl mx-auto px-4 py-8 animate-pulse">
          <div className="h-8 w-1/3 bg-gray-200 rounded mb-4" />
          <div className="h-4 w-2/3 bg-gray-200 rounded mb-8" />
          <div className="h-32 bg-gray-200 rounded" />
        </div>
      </PageLayout>
    );
  }

  if (!canAccessExpertFinder) {
    return null;
  }

  return (
    <PageLayout>
      <ExpertFinderMenu />
      {children}
    </PageLayout>
  );
}
