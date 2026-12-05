'use client';

import { FC } from 'react';
import {
  Flag,
  UserRoundPen,
  Users,
  DollarSign,
  FileCheck,
  BookOpen,
  EyeOff,
  Landmark,
  UserRoundSearch,
} from 'lucide-react';
import { SidebarNav, SidebarNavMenu, type SidebarNavItem } from '@/components/SidebarNav';
import { usePendingCounts } from '@/components/Moderators/PendingCountsContext';
import { useUser } from '@/contexts/UserContext';

const PENDING_MODERATION_HREF = '/moderators/pending-works';
const SCIENTIST_FINDER_HREF = '/moderators/scientist-finder';

/** Moderation pages hub editors may open too; the rest are for moderators. */
export const EDITOR_MODERATION_HREFS = [SCIENTIST_FINDER_HREF];

const navigationItems: SidebarNavItem[] = [
  {
    name: 'Audit',
    href: '/moderators/audit',
    icon: Flag,
    description: 'Review flagged content',
  },
  {
    name: 'Referral',
    href: '/moderators/referral',
    icon: Users,
    description: 'Manage referral program',
  },
  {
    name: 'Pending',
    href: PENDING_MODERATION_HREF,
    icon: FileCheck,
    description: 'Review pending submissions',
  },
  {
    name: 'Hidden from feed',
    href: '/moderators/hidden-feed',
    icon: EyeOff,
    description: 'Restore documents hidden from feeds',
  },
  {
    name: 'Journal',
    href: '/moderators/journal',
    icon: BookOpen,
    description: 'Create Registered Reports',
  },
  {
    name: 'Editors',
    href: '/moderators/editors',
    icon: UserRoundPen,
    description: 'Review editors activity',
  },
  {
    name: 'Auto-Payments',
    href: '/moderators/auto-payments',
    icon: DollarSign,
    description: 'Audit automated payments',
  },
  {
    name: 'DAF grants',
    href: '/moderators/daf-grants',
    icon: Landmark,
    description: 'Mark DAF grants received',
  },
  {
    name: 'Scientist Finder',
    href: SCIENTIST_FINDER_HREF,
    icon: UserRoundSearch,
    description: 'See sign-ups and grant passes',
  },
];

const getNavigationItems = (pendingCount: number, isModerator: boolean) =>
  navigationItems
    .filter((item) => isModerator || EDITOR_MODERATION_HREFS.includes(item.href))
    .map((item) =>
      item.href === PENDING_MODERATION_HREF ? { ...item, badgeCount: pendingCount } : item
    );

export const ModerationSidebar: FC = () => {
  const { totalCount } = usePendingCounts();
  const { user } = useUser();

  return <SidebarNav items={getNavigationItems(totalCount, !!user?.isModerator)} />;
};

export const ModerationMenu: FC = () => {
  const { totalCount } = usePendingCounts();
  const { user } = useUser();

  return (
    <SidebarNavMenu
      items={getNavigationItems(totalCount, !!user?.isModerator)}
      menuTitle="Choose moderation area"
      triggerFallbackLabel="Moderation"
    />
  );
};
