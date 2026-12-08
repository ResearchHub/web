'use client';

import { FC } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/utils/styles';
import { formatBadgeCount } from '@/utils/number';
import { BaseMenu, BaseMenuItem } from '@/components/ui/form/BaseMenu';
import { Button } from '@/components/ui/Button';

export interface SidebarNavItem {
  name: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  description: string;
  badgeCount?: number;
  disabled?: boolean;
}

const NavBadgeCount: FC<{ badgeCount?: number }> = ({ badgeCount }) => {
  if (!badgeCount || badgeCount <= 0) return null;

  return (
    <span className="inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-primary-600 px-1 text-[9px] font-medium leading-none text-white">
      {formatBadgeCount(badgeCount)}
    </span>
  );
};

interface SidebarNavMenuProps {
  items: SidebarNavItem[];
  menuTitle: string;
  triggerFallbackLabel: string;
}

/** A section's pages as a dropdown menu over its content, such as the moderators' pages. */
export const SidebarNavMenu: FC<SidebarNavMenuProps> = ({
  items,
  menuTitle,
  triggerFallbackLabel,
}) => {
  const pathname = usePathname();
  const router = useRouter();

  const activeItem = items.find(
    (item) => pathname === item.href || pathname.startsWith(item.href + '/')
  );
  const showActive = activeItem && !activeItem.disabled;

  return (
    <div className="w-full pb-4 tablet:!max-w-sm">
      <p className="text-xs text-gray-500 mb-2">{menuTitle}</p>

      <BaseMenu
        trigger={
          <Button
            variant="outlined"
            className="flex items-center space-x-2 w-full justify-between px-4 py-2"
          >
            <div className="flex items-center space-x-2">
              {showActive ? (
                <>
                  <activeItem.icon className="h-4 w-4" />
                  <span className="font-medium">{activeItem.name}</span>
                  <NavBadgeCount badgeCount={activeItem.badgeCount} />
                </>
              ) : (
                <span className="font-medium text-gray-500">{triggerFallbackLabel}</span>
              )}
            </div>
            <ChevronDown className="h-4 w-4" />
          </Button>
        }
        align="center"
        className="w-full"
        sameWidth={true}
      >
        {items.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
          const Icon = item.icon;

          if (item.disabled) {
            return (
              <BaseMenuItem
                key={item.name}
                disabled
                className="flex items-center space-x-2 opacity-50 cursor-not-allowed"
              >
                <Icon className="h-4 w-4 text-gray-400" />
                <div className="flex flex-col">
                  <span className="flex items-center gap-2 text-sm font-medium text-gray-500">
                    {item.name}
                    <NavBadgeCount badgeCount={item.badgeCount} />
                  </span>
                  <span className="text-xs text-gray-400">{item.description}</span>
                </div>
              </BaseMenuItem>
            );
          }

          return (
            <BaseMenuItem
              key={item.name}
              className={cn(
                'flex items-center space-x-2',
                isActive && 'bg-primary-50 text-primary-700'
              )}
              onSelect={() => router.push(item.href)}
            >
              <Icon className={cn('h-4 w-4', isActive ? 'text-primary-600' : 'text-gray-500')} />
              <div className="flex flex-col">
                <span className="flex items-center gap-2 text-sm font-medium">
                  {item.name}
                  <NavBadgeCount badgeCount={item.badgeCount} />
                </span>
                <span className="text-xs text-gray-500">{item.description}</span>
              </div>
            </BaseMenuItem>
          );
        })}
      </BaseMenu>
    </div>
  );
};
