'use client';

import type { MouseEvent } from 'react';
import Image from 'next/image';
import { VideoThumbnail } from '@/components/Embed/VideoThumbnail';
import { Avatar } from '@/components/ui/Avatar';
import type { Comment } from '@/types/comment';
import { formatTimestamp } from '@/utils/date';
import { cn } from '@/utils/styles';
import { getUpdatePreview, type UpdatePreview } from './updatePreview';

/** Where our own uploads live: the only pictures the image optimizer may fetch. */
const OWN_STORAGE = /^https:\/\/storage\.(?:prod|staging|dev)\.researchhub\.com\//;

function Figure({
  image,
  video,
  className,
}: Pick<UpdatePreview, 'image' | 'video'> & { className: string }) {
  if (video) return <VideoThumbnail embed={video} className={cn('rounded-none', className)} />;
  if (!image) return null;
  return (
    <span className={cn('relative block overflow-hidden bg-white', className)}>
      {OWN_STORAGE.test(image) ? (
        <Image src={image} alt="" fill sizes="400px" className="object-cover" />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={image} alt="" loading="lazy" className="h-full w-full object-cover" />
      )}
    </span>
  );
}

/**
 * One of the authors' updates: who wrote it and when, always in the top corner,
 * then its picture or video still, the line it opens with and its first words.
 * On its own in the row it runs the full width, its picture to the right of the
 * words.
 */
export function UpdateCard({
  update,
  href,
  onOpen,
  isAlone = false,
}: {
  update: Comment;
  href: string;
  /** Opens the update in place of following `href`. */
  onOpen: () => void;
  isAlone?: boolean;
}) {
  const { createdBy } = update;
  const { title, text, image, video } = getUpdatePreview(update);
  const hasFigure = Boolean(image || video);

  const open = (event: MouseEvent) => {
    // Leave "open in a new tab" to the browser.
    if (event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    onOpen();
  };

  return (
    <a
      href={href}
      onClick={open}
      className={cn(
        'flex w-full flex-col overflow-hidden rounded-xl border border-gray-200 bg-white text-gray-900 transition-colors hover:border-gray-300 hover:bg-gray-50/60',
        isAlone
          ? hasFigure && 'tablet:!grid tablet:!grid-cols-[1fr_260px] tablet:!grid-rows-[auto_1fr]'
          : 'h-[252px]'
      )}
    >
      <div
        className={cn('flex items-center gap-2 px-3.5 pb-2.5 pt-3.5', isAlone && 'tablet:!px-4')}
      >
        <Avatar
          src={createdBy.authorProfile?.profileImage}
          alt={createdBy.fullName}
          size="xs"
          disableTooltip
        />
        <time
          dateTime={update.createdDate}
          suppressHydrationWarning
          className="text-xs font-semibold text-gray-600 first-letter:uppercase"
        >
          {formatTimestamp(update.createdDate)}
        </time>
      </div>
      {hasFigure && (
        <Figure
          image={image}
          video={video}
          className={cn(
            'h-[96px] shrink-0 border-y border-gray-100',
            isAlone &&
              'h-[160px] tablet:!col-start-2 tablet:!row-span-2 tablet:!row-start-1 tablet:!h-[180px] tablet:!border-y-0 tablet:!border-l'
          )}
        />
      )}
      <span
        className={cn(
          'flex min-w-0 flex-col gap-1 px-3.5 pb-3.5 text-sm leading-5',
          hasFigure && 'pt-2.5',
          isAlone && 'tablet:!px-4 tablet:!pb-4 tablet:!pt-0'
        )}
      >
        {title && <span className="line-clamp-2 font-semibold">{title}</span>}
        <span
          className={cn(
            'whitespace-pre-line break-words text-gray-700',
            textLines({ hasFigure, hasTitle: Boolean(title), isAlone })
          )}
        >
          {text}
        </span>
      </span>
    </a>
  );
}

/** As many lines as the card has room for. */
function textLines({
  hasFigure,
  hasTitle,
  isAlone,
}: {
  hasFigure: boolean;
  hasTitle: boolean;
  isAlone: boolean;
}): string {
  if (isAlone) return hasTitle ? 'line-clamp-4' : 'line-clamp-6';
  if (hasFigure) return hasTitle ? 'line-clamp-2' : 'line-clamp-4';
  return hasTitle ? 'line-clamp-[7]' : 'line-clamp-[9]';
}
