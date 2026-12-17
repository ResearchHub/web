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
  Radar,
  Star,
} from 'lucide-react';
import { SidebarNav, SidebarNavMenu, type SidebarNavItem } from '@/components/SidebarNav';
import { usePendingCounts } from '@/components/Moderators/PendingCountsContext';

const PENDING_MODERATION_HREF = '/moderators/pending-works';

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
    name: 'Featured',
    href: '/moderators/featured',
    icon: Star,
    description: 'Order the homepage Featured lists',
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
    href: '/moderators/scientist-finder',
    icon: UserRoundSearch,
    description: 'See sign-ups and grant passes',
  },
  {
    name: 'Prospects',
    href: '/moderators/prospects',
    icon: Radar,
    description: 'People on X who want research done',
  },
];

const getNavigationItems = (pendingCount: number) =>
  navigationItems.map((item) =>
    item.href === PENDING_MODERATION_HREF ? { ...item, badgeCount: pendingCount } : item
  );

/** The moderation pages down the right sidebar, from 1024px up. */
export const ModerationSidebar: FC = () => {
  const { totalCount } = usePendingCounts();

  return <SidebarNav items={getNavigationItems(totalCount)} />;
};

/** The same pages as a dropdown over the page, below 1024px. */
export const ModerationMenu: FC = () => {
  const { totalCount } = usePendingCounts();

  return (
    <SidebarNavMenu
      items={getNavigationItems(totalCount)}
      menuTitle="Choose moderation area"
      triggerFallbackLabel="Moderation"
    />
  );
};
