'use client';

import Link from 'next/link';
import { AdminMenu } from '@/components/RfpLanding/AdminMenu';
import { Logo } from '@/components/ui/Logo';
import { cn } from '@/utils/styles';
import type { RfpView } from '../data/rfp';
import { isLightSet, type SetId } from '../theme';
import { BackButton } from './BackButton';
import { useRfpTabs } from './RfpTabs';

const LINK =
  'whitespace-nowrap text-[13px] tablet:text-[14.5px] font-medium text-[var(--o-text)] underline decoration-[color:var(--o-line-2)] underline-offset-4 hover:decoration-current';

/**
 * The line above the tabs. On the call it lies over the hero; on the other
 * tabs it stands in for the hero and says what this is.
 */
export function HeroBar({ rfp, title, set }: { rfp: RfpView; title: string; set: SetId }) {
  const { tab } = useRfpTabs();
  const variant = isLightSet(set) ? undefined : 'white';
  return (
    <header className="relative z-20 flex h-[68px] w-full items-center gap-1 px-5 tablet:gap-5 tablet:px-10 content-lg:px-16">
      <div className="-ml-2.5 flex shrink-0 items-center gap-1">
        <BackButton />
        <Link href="/" aria-label="ResearchHub home" className="flex h-10 items-center">
          {/* Beside the link, narrow phones only have room for the flask. */}
          <span className="min-[480px]:hidden">
            <Logo size={40} noText variant={variant} />
          </span>
          <span className="hidden min-[480px]:block">
            <Logo size={30} variant={variant} />
          </span>
        </Link>
      </div>

      {tab === 'call' ? (
        <a href="#how-it-works" className={cn(LINK, 'ml-auto mr-2 tablet:mr-0')}>
          <span className="tablet:hidden">Our process</span>
          <span className="hidden tablet:inline">Learn about our process</span>
        </a>
      ) : (
        // Nudged down: the logo's wordmark sits below the middle of its image.
        <p className="hidden min-w-0 flex-1 translate-y-1 truncate border-l border-[color:var(--o-line-2)] pl-5 text-[15px] font-semibold tablet:block">
          {title}
        </p>
      )}
      <AdminMenu
        forEveryone
        work={rfp.menuWork}
        rfpHref={rfp.rfpHref}
        className={cn(
          '-mr-2 shrink-0 text-[var(--o-text)] hover:bg-[rgb(var(--o-text-rgb)/0.08)]',
          tab !== 'call' && 'ml-auto'
        )}
      />
    </header>
  );
}
