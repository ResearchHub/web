'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { BackButton } from '@/app/consciousness/components/BackButton';
import { Logo } from '@/components/ui/Logo';
import type { Work } from '@/types/work';
import { cn } from '@/utils/styles';
import { AdminMenu } from '../AdminMenu';
import { useRfpTabs } from './RfpTabsContext';

/**
 * The line above the tabs: back, the logo, and the RFP's "More" menu, which
 * everyone gets ("View RFP page"; its editors also get their tools). On the
 * call it lies over the hero, with the page's own link at the right
 * (`callLink`, such as "How to apply"); on the other tabs it stands in for
 * the hero and says what this is.
 */
export function RfpTabsBar({
  title,
  work,
  rfpHref,
  callLink,
}: {
  /** The RFP's title. */
  title: string;
  /** The RFP post, trimmed by `menuWork`. */
  work: Work | null;
  rfpHref: string | null;
  callLink?: ReactNode;
}) {
  const { tab, look } = useRfpTabs();
  const overDarkHero = tab === 'call' && look.heroClassName;
  const variant = look.dark || overDarkHero ? 'white' : undefined;
  return (
    <header
      style={overDarkHero ? look.style : undefined}
      className={cn(
        'relative z-20 flex h-[68px] w-full items-center gap-1 px-5 text-[var(--rt-text)] tablet:gap-5 tablet:px-10 content-lg:px-16',
        overDarkHero && cn(look.heroClassName, 'bg-[var(--rt-ground)] tablet:bg-transparent')
      )}
    >
      {/* BackButton draws with the /consciousness names for these colours. */}
      <div className="-ml-2.5 flex shrink-0 items-center gap-1 [--o-text-rgb:var(--rt-text-rgb)] [--o-text:var(--rt-text)]">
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
        <span className="ml-auto mr-2 flex items-center text-[13px] tablet:mr-0 tablet:text-[14.5px]">
          {callLink}
        </span>
      ) : (
        // Nudged down: the logo's wordmark sits below the middle of its image.
        <p className="hidden min-w-0 flex-1 translate-y-1 truncate border-l border-[color:var(--rt-line-2)] pl-5 text-[15px] font-semibold tablet:block">
          {title}
        </p>
      )}
      <AdminMenu
        forEveryone
        work={work}
        rfpHref={rfpHref}
        className={cn(
          '-mr-2 shrink-0 text-[var(--rt-text)] hover:bg-[rgb(var(--rt-text-rgb)/0.08)]',
          tab !== 'call' && 'ml-auto'
        )}
      />
    </header>
  );
}
