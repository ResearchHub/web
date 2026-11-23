'use client';

import { UpNextAction, UpNextIcon } from '@/components/Funding/dashboard/UpNext';
import type { UpNextItem } from '@/components/Funding/dashboard/lib/myFundingModel';
import { buttonVariants } from '@/components/ui/Button';
import { RESOURCE_LINKS } from '@/app/layouts/components/helpLinks';
import { cn } from '@/utils/styles';
import { HomePromptLine } from '../HomePromptLine';
import { HOME_CARD } from './HomeForYou';
import { WELCOME_STEPS } from './homeForYouModel';

const STAGGER_MS = 120;
const FIRST_DELAY_MS = 150;
const DOCS_HREF = RESOURCE_LINKS.find((link) => link.label === 'Docs')?.href;

const ACTION = cn(
  buttonVariants({ variant: 'outlined', size: 'sm' }),
  'h-9 w-fit px-3.5 text-sm font-semibold'
);

/** The first way in drafts from a sentence, so its card holds the prompt instead of a button. */
const promptsInstead = (step: UpNextItem) => step.draft === 'fund';

/**
 * A brand-new user's welcome: three ways in, arriving one after another. The
 * first is the homepage's prompt itself; the others start a proposal and point
 * to the open RFPs below.
 */
export function HomeWelcome({ firstName }: { readonly firstName: string }) {
  return (
    <div>
      <h1 className="font-serif text-[28px] font-medium leading-[1.1] tracking-tight text-gray-900 tablet:!text-[34px]">
        Welcome to ResearchHub{firstName ? `, ${firstName}` : ''}.
      </h1>
      <p className="mt-1.5 text-[14.5px] text-gray-500">
        Three ways to start.{' '}
        {DOCS_HREF && (
          <a
            href={DOCS_HREF}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-primary-600 hover:underline"
          >
            How ResearchHub works
          </a>
        )}
      </p>

      <ol className="mt-5 grid grid-cols-1 gap-4 tablet:!grid-cols-2 wide:!grid-cols-3">
        {WELCOME_STEPS.map((step, index) => (
          <li
            key={step.key}
            style={{ animationDelay: `${FIRST_DELAY_MS + index * STAGGER_MS}ms` }}
            className={cn(
              HOME_CARD,
              'animate-rise-in motion-reduce:animate-none',
              promptsInstead(step) && 'tablet:!col-span-2 wide:!col-span-1'
            )}
          >
            <div className="flex gap-3">
              <UpNextIcon item={step} />
              <div className="min-w-0">
                <p className="text-[15px] font-semibold leading-snug text-gray-900">{step.title}</p>
                <p className="mt-0.5 text-[13.5px] text-gray-500">{step.detail}</p>
              </div>
            </div>
            <div className="mt-auto pt-4">
              {promptsInstead(step) ? (
                <HomePromptLine />
              ) : (
                <UpNextAction item={step} className={ACTION} />
              )}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
