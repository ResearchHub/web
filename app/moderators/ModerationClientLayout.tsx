'use client';

import { ReactNode, useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { LayoutWithRightSidebar } from '../layouts/LayoutWithRightSidebar';
import { ModerationSidebar, ModerationMenu } from '@/components/Moderators/ModerationSidebar';
import { useUser } from '@/contexts/UserContext';
import { LoadingSkeleton } from '../layouts/components/LoadingSkeleton';
import { isHubEditorOrModerator } from '@/utils/permissions';
import { EDITOR_MODERATION_HREFS } from '@/components/Moderators/ModerationSidebar';

interface ModerationClientLayoutProps {
  readonly children: ReactNode;
}

const FULL_WIDTH_CLASS =
  'tablet:!max-w-full content-md:!max-w-full content-lg:!max-w-full content-xl:!max-w-full';

export default function ModerationClientLayout({ children }: ModerationClientLayoutProps) {
  const { user, isLoading } = useUser();
  const router = useRouter();

  const pathname = usePathname();
  const isFullWidthTablePage =
    pathname === '/moderators/referral' ||
    pathname === '/moderators/editors' ||
    pathname === '/moderators/scientist-finder';

  // Hub editors may open only the pages they share with moderators.
  const canView =
    !!user?.isModerator ||
    (EDITOR_MODERATION_HREFS.includes(pathname) && isHubEditorOrModerator(user));

  useEffect(() => {
    if (!isLoading && !canView) {
      router.push('/');
    }
  }, [isLoading, canView, router]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-white">
        <LoadingSkeleton />
      </div>
    );
  }

  if (!canView) {
    return null;
  }

  return (
    <LayoutWithRightSidebar
      rightSidebar={<ModerationSidebar />}
      mobileMenu={<ModerationMenu />}
      className={isFullWidthTablePage ? FULL_WIDTH_CLASS : undefined}
    >
      {children}
    </LayoutWithRightSidebar>
  );
}
