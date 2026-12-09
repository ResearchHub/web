'use client';

import { FC, ReactNode } from 'react';
import { Avatar } from '@/components/ui/Avatar';
import { AvatarStack } from '@/components/ui/AvatarStack';
import { Tooltip } from '@/components/ui/Tooltip';
import { formatTimeAgoShort } from '@/utils/date';
import type { AuthorProfile } from '@/types/authorProfile';

/** The avatar column: 36px, with the hairline between posts starting past it and its gap. */
export const ACTIVITY_POST_SHELL_CLASS = 'py-3.5 tablet:after:left-[48px]';

/** Photos stacked when several people acted together, as many as are shown. */
const MAX_STACKED_PHOTOS = 3;

/** One person's photo, or several overlapping, the first on the left. */
function PostAvatar({ people }: Readonly<{ people: AuthorProfile[] }>) {
  const [lead] = people;
  if (people.length === 1) {
    return (
      <Avatar src={lead.profileImage} alt={lead.fullName || 'User'} size={36} authorId={lead.id} />
    );
  }
  return (
    <AvatarStack
      items={people.map((person) => ({
        src: person.profileImage || '',
        alt: person.fullName || 'User',
        authorId: person.id || undefined,
      }))}
      size={36}
      maxItems={MAX_STACKED_PHOTOS}
      spacing={-14}
      showLabel={false}
      className="flex-shrink-0"
    />
  );
}

/** The post's time at the end of its byline, with the full date on hover. */
export function PostTime({ timestamp }: Readonly<{ timestamp: string }>) {
  return (
    <Tooltip
      content={new Date(timestamp).toLocaleString()}
      wrapperAs="span"
      wrapperClassName="h-auto text-gray-400"
    >
      <time dateTime={timestamp} className="cursor-default whitespace-nowrap">
        · {formatTimeAgoShort(timestamp)}
      </time>
    </Tooltip>
  );
}

interface ActivityPostLayoutProps {
  /** Whoever acted; several are stacked, the first three shown. */
  people: AuthorProfile[];
  /** One running line: who, what they did and when. */
  byline: ReactNode;
  /** The ⋯ menu, at the byline's right end. */
  menu?: ReactNode;
  /** What sits under the byline: the words, the work. */
  children?: ReactNode;
}

/** A compact activity post: a photo column, then the byline (centred on the photo) and everything under it. */
export const ActivityPostLayout: FC<ActivityPostLayoutProps> = ({
  people,
  byline,
  menu,
  children,
}) => {
  if (!people[0]) return null;

  return (
    <div className="grid grid-cols-[2.25rem_minmax(0,1fr)] gap-x-3">
      {/* A stack is wider than the photo column, so it and its byline share both
          columns' row, and what's under them keeps the column past the photo. */}
      <div className="col-span-2 flex min-w-0 items-center gap-3">
        <PostAvatar people={people} />
        <div className="flex min-h-9 min-w-0 flex-1 items-center gap-2">
          <div className="min-w-0 flex-1 text-sm leading-5 text-gray-600">{byline}</div>
          {menu && <div className="-mr-1.5 flex-shrink-0">{menu}</div>}
        </div>
      </div>
      {children && <div className="col-start-2 min-w-0">{children}</div>}
    </div>
  );
};
