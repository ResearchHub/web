'use client';

import { FC } from 'react';
import Link from 'next/link';
import { Star } from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { cn } from '@/utils/styles';
import { ActivityCtaButton } from './ActivityCtaButton';
import { WorkCoverArt } from './WorkCoverArt';
import type {
  ActivityCta,
  ActivityWork,
  WorkCoverPresentation,
  WorkCoverStat,
} from '../lib/activityWork.utils';

/** Money set like the funding pages: monospaced, green when on hand, dark when asked for. */
function ChipStat({ stat }: Readonly<{ stat: WorkCoverStat }>) {
  if (stat.tone === 'rating') {
    return (
      <span className="text-gray-600">
        <Star
          className="mr-0.5 inline h-3 w-3 fill-amber-400 align-[-1px] text-amber-400"
          aria-hidden
        />
        {stat.value}
      </span>
    );
  }
  return (
    <span>
      {stat.inlineLabel ?? stat.label}{' '}
      <span
        className={cn(
          'font-mono font-bold tabular-nums',
          stat.tone === 'ask' ? 'text-gray-900' : 'text-emerald-600'
        )}
      >
        {stat.value}
      </span>
    </span>
  );
}

interface ActivityWorkChipProps {
  work: ActivityWork;
  cover: WorkCoverPresentation;
  cta: ActivityCta;
  /** Opens the post's side panel, for a "Read review" or "Read update" action. */
  onOpenComment?: () => void;
  /** Fired when the reader follows the chip to the work. */
  onNavigate?: () => void;
  /**
   * `cover` puts the cover across the top; `thumbnail` puts a small one beside
   * the title, for lists where height matters more than the art, and leaves the
   * action to the post above it on a phone.
   */
  layout?: 'cover' | 'thumbnail';
  className?: string;
}

/** Whose work it is, with the author's photo, then its rating and money, joined by dots. */
function MetaLine({
  cover,
  className,
}: Readonly<{ cover: WorkCoverPresentation; className?: string }>) {
  const photo = cover.eyebrowAuthor?.profileImage;
  return (
    <div
      className={cn('flex min-w-0 items-center gap-1.5 text-xs leading-4 text-gray-500', className)}
    >
      {photo && <Avatar src={photo} alt={cover.owner || 'Author'} size={16} disableTooltip />}
      {/* Only the name shortens when space runs out, never past a few letters; the
          rating and money stay whole. */}
      <span className="flex min-w-0 items-center">
        {cover.owner && <span className="min-w-[2.5rem] truncate">{cover.owner}</span>}
        {cover.stats.length > 0 && (
          <span className="flex-shrink-0 whitespace-pre">
            {cover.stats.map((stat, index) => (
              <span key={stat.label}>
                {(cover.owner || index > 0) && ' · '}
                <ChipStat stat={stat} />
              </span>
            ))}
          </span>
        )}
      </span>
    </div>
  );
}

/** Whose work it is, with the author's photo, on a line of its own. */
function OwnerLine({ cover }: Readonly<{ cover: WorkCoverPresentation }>) {
  const photo = cover.eyebrowAuthor?.profileImage;
  if (!cover.owner) return null;
  return (
    <div className="flex min-w-0 items-center gap-1.5 text-xs leading-4 text-gray-500">
      {photo && <Avatar src={photo} alt={cover.owner} size={16} disableTooltip />}
      <span className="truncate">{cover.owner}</span>
    </div>
  );
}

/** The work's rating and money, joined by dots. */
function StatsLine({ cover }: Readonly<{ cover: WorkCoverPresentation }>) {
  return (
    <span className="whitespace-pre text-xs leading-4 text-gray-500">
      {cover.stats.map((stat, index) => (
        <span key={stat.label}>
          {index > 0 && ' · '}
          <ChipStat stat={stat} />
        </span>
      ))}
    </span>
  );
}

/** The cover, cropped to whatever box its parent gives it. */
function Thumb({
  work,
  cover,
  className,
  sizes,
}: Readonly<{
  work: ActivityWork;
  cover: WorkCoverPresentation;
  className: string;
  sizes: string;
}>) {
  return (
    <div className={cn('relative isolate flex-shrink-0 overflow-hidden bg-gray-100', className)}>
      <WorkCoverArt imageUrl={work.imageUrl} title={work.title} brand={cover.brand} sizes={sizes} />
    </div>
  );
}

/**
 * The work a post is about, in a soft gray tile: its cover across the top as a 4:1
 * strip, the crop the /fund cards and the homepage use, then its title, and under it
 * whose it is (with the author's photo), its rating and money, and the post's one
 * action as text at the right.
 */
export const ActivityWorkChip: FC<ActivityWorkChipProps> = ({
  work,
  cover,
  cta,
  onOpenComment,
  onNavigate,
  layout = 'cover',
  className,
}) => {
  const action = (
    <ActivityCtaButton cta={cta} work={work} onOpenComment={onOpenComment} appearance="text" />
  );

  if (layout === 'thumbnail') {
    return (
      <div
        className={cn(
          'flex min-h-[100px] overflow-hidden rounded-xl bg-gray-50 transition-colors hover:bg-gray-100',
          className
        )}
      >
        {/* The cover fills the box's left edge, top to bottom, however tall the
            text beside it runs. The title links to the same place; the cover is
            a larger target for it. */}
        <Link
          href={work.href}
          onClick={onNavigate}
          tabIndex={-1}
          aria-hidden
          className="group relative w-24 flex-shrink-0 tablet:!w-32"
        >
          <Thumb work={work} cover={cover} className="absolute inset-0" sizes="128px" />
        </Link>
        {/* The title, then set apart under it whose it is, and its rating and
            money, each on a line of its own. The action joins the last line from
            tablet up; on a phone there is no room, and the post's words above
            open the same thing. */}
        <div className="flex min-w-0 flex-1 flex-col justify-center px-3.5 py-3 tablet:!px-4">
          <Link href={work.href} onClick={onNavigate} className="group block">
            <div className="line-clamp-2 text-[14.5px] font-semibold leading-5 tracking-[-0.005em] text-gray-900 group-hover:underline">
              {work.title}
            </div>
          </Link>
          <div className="mt-2.5 flex flex-col gap-1.5">
            <OwnerLine cover={cover} />
            <div
              className={cn(
                'flex min-h-4 items-center gap-3',
                cover.stats.length === 0 && 'hidden tablet:!flex'
              )}
            >
              <StatsLine cover={cover} />
              <div className="-my-2 ml-auto hidden tablet:!block">{action}</div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        'overflow-hidden rounded-xl bg-gray-50 transition-colors hover:bg-gray-100',
        className
      )}
    >
      <Link href={work.href} onClick={onNavigate} className="group block">
        <Thumb
          work={work}
          cover={cover}
          className="aspect-[4/1] w-full"
          sizes="(max-width: 640px) 100vw, 640px"
        />
        <div className="px-3 pt-2.5">
          <div className="line-clamp-2 text-[14.5px] font-semibold leading-5 text-gray-900 group-hover:underline">
            {work.title}
          </div>
        </div>
      </Link>
      {/* On a phone the meta line gets the tile's width and the action the line
          under it; from tablet up they share a line and the name shortens first. */}
      <div className="flex flex-col gap-x-3 pb-1.5 pl-3 pr-1.5 pt-1 tablet:flex-row tablet:items-center">
        <MetaLine cover={cover} className="pr-1.5 tablet:flex-1 tablet:pr-0" />
        <div className="self-end tablet:ml-auto tablet:self-auto">{action}</div>
      </div>
    </div>
  );
};
