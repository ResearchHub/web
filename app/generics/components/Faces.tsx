'use client';

import { AuthorTooltip } from '@/components/ui/AuthorTooltip';
import { Avatar } from '@/components/ui/Avatar';
import type { RfpView } from '../data/rfp';

/**
 * Who has put money in: the faces of the pool's backers, overlapping, or the
 * funder's logo while no one else has given. It renders block elements, so
 * its parent must not be a paragraph.
 */
export function Faces({ rfp, size, max = 4 }: { rfp: RfpView; size: number; max?: number }) {
  if (rfp.backers.length > 0) {
    return (
      <span className="flex shrink-0 -space-x-2">
        {rfp.backers.slice(0, max).map((backer) => (
          <span
            key={backer.id}
            className="relative flex rounded-full ring-2 ring-[var(--gx-ground)] hover:z-10"
          >
            <AuthorTooltip authorId={backer.authorId} placement="top">
              <Avatar
                src={backer.avatarUrl}
                alt={backer.name}
                size={size}
                authorId={backer.authorId}
                disableTooltip
              />
            </AuthorTooltip>
          </span>
        ))}
      </span>
    );
  }
  if (!rfp.funder?.logoUrl) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- a small logo from the API's storage
    <img
      src={rfp.funder.logoUrl}
      alt={rfp.funder.name}
      width={size}
      height={size}
      style={{ width: size, height: size }}
      className="shrink-0 rounded-full bg-[var(--gx-ground-2)] object-cover ring-1 ring-[rgb(var(--gx-text-rgb)/0.28)]"
    />
  );
}
