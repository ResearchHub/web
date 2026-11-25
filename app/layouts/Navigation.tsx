'use client';

import { useAuthenticatedAction } from '@/contexts/AuthModalContext';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Icon from '@/components/ui/icons/Icon';
import { IconName } from '@/components/ui/icons/Icon';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faHouse as faHouseSolid } from '@fortawesome/pro-solid-svg-icons';
import { faHouse as faHouseLight } from '@fortawesome/pro-light-svg-icons';
import { Bot, Star } from 'lucide-react';
import { isHomeTabPath } from '@/hooks/useFundTabs';
import { cn } from '@/utils/styles';

interface NavIcon {
  light: IconName;
  solid: IconName;
}

type NavIconKey = 'fund' | 'journal' | 'home';

interface NavigationItem {
  label: string;
  href: string;
  iconKey?: NavIconKey;
  description: string;
  requiresAuth?: boolean;
  isUnimplemented?: boolean;
  isFontAwesome?: boolean;
  isLucideStar?: boolean;
  isLucideBot?: boolean;
  isHome?: boolean;
}

interface NavigationProps {
  currentPath: string;
  onUnimplementedFeature: (featureName: string) => void;
  forceMinimize?: boolean;
  /** A parent scrolls the nav along with what follows it, so it neither grows nor scrolls itself. */
  inScrollArea?: boolean;
  /** Runs once a link is followed: the menu holding the nav closes. */
  onNavigate?: () => void;
}

const HOME_ICON_SIZE = 22;

const navIconMap: Record<NavIconKey, NavIcon> = {
  home: {
    light: 'home1',
    solid: 'home2',
  },
  fund: {
    light: 'fund',
    solid: 'solidHand',
  },
  journal: {
    light: 'rhJournal1',
    solid: 'rhJournal2',
  },
};

export const Navigation: React.FC<NavigationProps> = ({
  currentPath,
  onUnimplementedFeature,
  forceMinimize = false,
  inScrollArea = false,
  onNavigate,
}) => {
  const navigationItems: NavigationItem[] = [
    {
      label: 'Home',
      href: '/',
      iconKey: 'home',
      isFontAwesome: true,
      isHome: true,
      description: 'Navigate to the home page',
    },
    {
      label: 'My Funding',
      href: '/my-funding',
      iconKey: 'fund',
      description: 'View your funding activity',
    },
    {
      label: 'Peer Review',
      href: '/peer-review',
      isLucideStar: true,
      description: 'Earn RSC for completing peer reviews',
    },
    {
      label: 'Journal',
      href: '/journal',
      iconKey: 'journal',
      description: 'Read and publish research papers',
    },
    {
      label: 'AI Agents',
      href: '/agents',
      isLucideBot: true,
      description: 'Connect your AI agent to ResearchHub',
    },
  ];

  const getButtonStyles = (isActive: boolean) => {
    return cn(
      'flex w-full items-center rounded-lg px-3 py-2.5 text-[15px] font-medium transition-colors',
      forceMinimize && '!justify-center !px-2',
      isActive
        ? 'bg-primary-50 font-semibold text-primary-600'
        : 'font-medium text-gray-700 hover:bg-gray-50'
    );
  };

  const isPathActive = (path: string, isHome?: boolean) => {
    if (isHome) {
      return isHomeTabPath(currentPath);
    }

    if (path === '/peer-review') {
      return currentPath.startsWith('/peer-review');
    }

    if (path === '/my-funding') {
      return currentPath === '/my-funding';
    }

    return path === currentPath;
  };

  const NavLink: React.FC<{
    item: NavigationItem;
    onUnimplementedFeature: (featureName: string) => void;
  }> = ({ item, onUnimplementedFeature }) => {
    const { executeAuthenticatedAction } = useAuthenticatedAction();
    const router = useRouter();
    const isActive = isPathActive(item.href, item.isHome);
    const buttonStyles = getButtonStyles(isActive);

    const iconColor = isActive ? '#3971ff' : '#404040';

    const getIconName = (): IconName | undefined => {
      if (!item.iconKey) return undefined;

      const iconSet = navIconMap[item.iconKey];
      return isActive && iconSet.solid ? iconSet.solid : iconSet.light;
    };

    const handleClick = (e: React.MouseEvent) => {
      if (item.isUnimplemented) {
        e.preventDefault();
        onUnimplementedFeature(item.label);
        return;
      }

      if (item.requiresAuth) {
        e.preventDefault();
        executeAuthenticatedAction(() => {
          router.push(item.href);
          onNavigate?.();
        });
        return;
      }
      onNavigate?.();
    };

    const isHomeIcon = item.isFontAwesome && item.iconKey === 'home';
    const homeIcon = isActive ? faHouseSolid : faHouseLight;
    const [homeIconWidth, homeIconHeight] = homeIcon.icon;

    const iconContainerClass = cn(
      'flex h-[26px] w-[26px] flex-shrink-0 items-center justify-center',
      forceMinimize ? 'mr-0' : 'mr-3.5'
    );

    const textContainerClass = forceMinimize ? 'hidden' : 'flex w-full min-w-0 items-center';

    const label = <span className="min-w-0 truncate">{item.label}</span>;

    return (
      <Link
        href={item.href}
        onClick={handleClick}
        className={buttonStyles}
        aria-current={isActive ? 'page' : undefined}
        scroll={false}
      >
        <div className={iconContainerClass}>
          {isHomeIcon ? (
            <FontAwesomeIcon
              icon={homeIcon}
              fontSize={HOME_ICON_SIZE}
              style={{
                width: (HOME_ICON_SIZE * homeIconWidth) / homeIconHeight,
                height: HOME_ICON_SIZE,
              }}
              color={iconColor}
            />
          ) : item.isLucideStar ? (
            <Star
              size={22}
              color={iconColor}
              strokeWidth={isActive ? 2 : 2}
              fill={isActive ? iconColor : 'none'}
            />
          ) : item.isLucideBot ? (
            <Bot size={22} color={iconColor} strokeWidth={isActive ? 2.25 : 2} />
          ) : item.iconKey ? (
            <Icon name={getIconName() as IconName} size={26} color={iconColor} />
          ) : (
            <div className="w-[26px] h-[26px]" />
          )}
        </div>
        <div className={textContainerClass}>{label}</div>
      </Link>
    );
  };

  return (
    <nav
      aria-label="Primary navigation"
      className={cn(
        'px-3 pt-6',
        !inScrollArea && 'flex-1 overflow-y-auto',
        forceMinimize && '!px-2'
      )}
    >
      <div className="space-y-2">
        {navigationItems.map((item) => (
          <NavLink key={item.label} item={item} onUnimplementedFeature={onUnimplementedFeature} />
        ))}
      </div>
    </nav>
  );
};
