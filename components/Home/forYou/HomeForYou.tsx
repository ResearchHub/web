'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { ReviewScoreStars } from '@/components/Activity/amounts/ReviewScoreStars';
import { UpNextAction, UpNextIcon } from '@/components/Funding/dashboard/UpNext';
import type { UpNextItem } from '@/components/Funding/dashboard/lib/myFundingModel';
import { Avatar } from '@/components/ui/Avatar';
import { buttonVariants } from '@/components/ui/Button';
import { formatTimeAgo } from '@/utils/date';
import { cn } from '@/utils/styles';
import { HOME_COLUMN_LABEL } from '../homeLayout';
import type { HomeUpdate } from './homeForYouModel';

/** The shell the homepage's own cards share with the open funding cards beside them. */
export const HOME_CARD = 'flex flex-col rounded-[13px] border border-gray-200 bg-white p-4';

const PRIMARY_ACTION = cn(buttonVariants({ size: 'sm' }), 'h-9 w-fit px-3.5 text-sm font-semibold');
const SECONDARY_ACTION = cn(
  buttonVariants({ variant: 'outlined', size: 'sm' }),
  'h-9 w-fit px-3.5 text-sm font-semibold'
);

function CardLabel({
  children,
  aside,
}: {
  readonly children: ReactNode;
  readonly aside?: ReactNode;
}) {
  return (
    <div className="mb-3 flex items-center justify-between gap-2">
      <span className={HOME_COLUMN_LABEL}>{children}</span>
      {aside && <span className="text-xs text-gray-400">{aside}</span>}
    </div>
  );
}

/** The one thing the user should do next, with the button that does it. */
export function NextUpCard({ item }: { readonly item: UpNextItem }) {
  return (
    <section className={HOME_CARD} aria-label="Up next">
      <CardLabel>Up next</CardLabel>
      <div className="flex gap-3">
        <UpNextIcon item={item} />
        <div className="min-w-0">
          <p className="text-[15px] font-semibold leading-snug text-gray-900">{item.title}</p>
          <p className="mt-0.5 line-clamp-2 text-[13.5px] text-gray-500">{item.detail}</p>
        </div>
      </div>
      <div className="mt-auto pt-4">
        <UpNextAction item={item} className={PRIMARY_ACTION} />
      </div>
    </section>
  );
}

/** The newest thing worth knowing: who did what, on which work, and a line of it. */
export function UpdateCard({ update }: { readonly update: HomeUpdate }) {
  return (
    <section className={HOME_CARD} aria-label="Latest">
      <CardLabel aside={formatTimeAgo(update.timestamp)}>
        {update.about === 'yours' ? 'Latest on your work' : 'New on ResearchHub'}
      </CardLabel>
      <div className="flex gap-3">
        <Avatar src={update.actor.image} alt={update.actor.name} size={40} disableTooltip />
        <div className="min-w-0 text-[14px] leading-snug">
          <p className="text-gray-500">
            <span className="font-semibold text-gray-900">{update.actor.name}</span> {update.action}
            {update.amount && (
              <span className="font-semibold text-green-700"> {update.amount}</span>
            )}
            {update.score != null && (
              <>
                {' '}
                <ReviewScoreStars score={update.score} size="sm" compact className="align-middle" />
              </>
            )}
          </p>
          <Link
            href={update.href}
            className="mt-0.5 line-clamp-2 font-semibold text-gray-900 hover:underline"
          >
            {update.title}
          </Link>
          {update.quote && (
            <p className="mt-1.5 line-clamp-2 text-[13.5px] text-gray-500">“{update.quote}”</p>
          )}
        </div>
      </div>
      <div className="mt-auto pt-4">
        <Link href={update.href} className={SECONDARY_ACTION}>
          {update.actionLabel}
        </Link>
      </div>
    </section>
  );
}

/**
 * A member's two cards, side by side from the tablet up: what to do next, and
 * the latest that happened on their work (or on the site, when nothing did).
 */
export function HomeForYou({
  nextUp,
  update,
}: {
  readonly nextUp: UpNextItem;
  readonly update: HomeUpdate | null;
}) {
  return (
    <div className="grid grid-cols-1 gap-4 tablet:!grid-cols-2">
      <NextUpCard item={nextUp} />
      {update && <UpdateCard update={update} />}
    </div>
  );
}
