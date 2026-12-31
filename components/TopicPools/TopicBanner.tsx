import type { ReactNode } from 'react';
import { PAGE_CONTAINER } from '@/app/layouts/pageWidth';
import { cn } from '@/utils/styles';
import { DISPLAY } from './look';
import { Trail, type TrailStep } from './Trail';

/** Sizes the banner's picture: across the screen on a phone, out to its right edge on a desktop. */
export const BANNER_PICTURE =
  '-mx-4 h-52 w-[calc(100%+2rem)] max-w-none object-cover tablet:!-mx-8 tablet:!w-[calc(100%+4rem)] lg:!ml-0 lg:!h-[400px] lg:!min-h-full lg:!w-[calc(100%+2rem+max(0px,(100vw-1320px)/2))]';

/** The band across the top of a pool's, a question's or a proposal's page: its title on color, beside its picture. */
export function TopicBanner({
  trail,
  here,
  title,
  picture,
  children,
}: {
  /** The pages this one sits under, and what it is itself. */
  readonly trail: readonly TrailStep[];
  readonly here: string;
  readonly title: string;
  /** Give it `BANNER_PICTURE`. */
  readonly picture: ReactNode;
  readonly children?: ReactNode;
}) {
  return (
    <div className="overflow-hidden bg-primary-50">
      <div className={cn(PAGE_CONTAINER, 'grid items-stretch gap-6 lg:!grid-cols-[1.25fr_1fr]')}>
        <div className="py-6 tablet:!py-12">
          <Trail steps={trail} here={here} />
          <h1
            className={cn(
              DISPLAY,
              'mt-3 text-balance text-[38px] leading-none text-navy tablet:!text-[56px]'
            )}
          >
            {title}
          </h1>
          {children}
        </div>
        {picture}
      </div>
    </div>
  );
}
