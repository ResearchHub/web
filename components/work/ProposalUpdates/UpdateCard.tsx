'use client';

import type { MouseEvent } from 'react';
import Image from 'next/image';
import { VideoThumbnail } from '@/components/Embed/VideoThumbnail';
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
 * One of the authors' updates: its picture or video still on top, then its date,
 * the line it opens with and its first words, larger when it has no picture. On
 * its own in the row it runs the full width, its picture beside the words.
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
        isAlone ? hasFigure && 'tablet:!flex-row' : 'h-[286px]'
      )}
    >
      {hasFigure && (
        <Figure
          image={image}
          video={video}
          className={cn(
            'h-[136px] shrink-0 border-b border-gray-100',
            isAlone &&
              'h-[180px] tablet:!h-[220px] tablet:!w-[300px] tablet:!border-b-0 tablet:!border-r'
          )}
        />
      )}
      <span className={cn('flex min-w-0 flex-col gap-1.5 p-4', isAlone && 'tablet:!p-5')}>
        <time
          dateTime={update.createdDate}
          suppressHydrationWarning
          className="text-[13px] font-semibold leading-[18px] text-gray-600 first-letter:uppercase"
        >
          {formatTimestamp(update.createdDate)}
        </time>
        {title && (
          <span className="line-clamp-2 text-base font-semibold leading-[22px]">{title}</span>
        )}
        <span
          className={cn(
            'whitespace-pre-line break-words',
            hasFigure && !isAlone
              ? 'text-sm leading-[21px] text-gray-700'
              : 'text-base leading-6 text-gray-900',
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
