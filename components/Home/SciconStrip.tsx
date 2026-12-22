'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import Cookies from 'js-cookie';
import { Play, X } from 'lucide-react';
import { SCICON, SCICON_STRIP_CLOSED_COOKIE, SCICON_TALKS } from '@/constants/scicon';
import AnalyticsService, { LogEvent } from '@/services/analytics.service';

/**
 * A slim dark violet strip on the homepage, in SciCon's colours, saying its
 * talks are online and who gave them, with their faces; the whole strip opens
 * /scicon. Under the hero, so members and visitors both pass it. On phones the
 * words get a row of their own under the faces. The X closes it for good: a
 * cookie, which the server reads (`closed`) so it never flashes up again.
 */
export function SciconStrip({ closed }: { readonly closed: boolean }) {
  // The cookie too: coming back to the page may reuse what the server sent
  // before the strip was closed.
  const [isClosed, setIsClosed] = useState(
    () => closed || Cookies.get(SCICON_STRIP_CLOSED_COOKIE) != null
  );
  if (isClosed) return null;

  const close = () => {
    Cookies.set(SCICON_STRIP_CLOSED_COOKIE, '1', { expires: 365, sameSite: 'lax' });
    setIsClosed(true);
  };

  return (
    <div className="relative mt-4">
      <Link
        href="/scicon"
        onClick={() => void AnalyticsService.logEvent(LogEvent.SCICON_HOME_STRIP_CLICKED)}
        className="group relative isolate flex flex-wrap items-center gap-x-2 gap-y-2.5 overflow-hidden rounded-2xl bg-gradient-to-r from-violet-950 via-indigo-950 to-navy py-3.5 pl-4 pr-12 transition-shadow hover:shadow-lg hover:shadow-violet-950/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2 tablet:!flex-nowrap tablet:!gap-x-4 tablet:!pl-5 tablet:!pr-14"
      >
        <span
          aria-hidden
          className="pointer-events-none absolute -left-10 top-1/2 -z-10 h-40 w-72 -translate-y-1/2 rounded-full bg-violet-500/25 blur-2xl"
        />
        <span className="flex shrink-0 -space-x-1.5 [@media(max-width:359px)]:-space-x-3">
          {/* Each face sits over the next, so none is cut by its neighbour's edge.
              Closer together on the narrowest phones, to leave room for Watch. */}
          {SCICON_TALKS.slice(0, 5).map((speaker, index) => (
            <Image
              key={speaker.slug}
              src={`/scicon/avatars/${speaker.slug}.jpg`}
              alt=""
              width={40}
              height={40}
              style={{ zIndex: 5 - index }}
              className="relative h-9 w-9 rounded-full object-cover ring-2 ring-white tablet:!h-10 tablet:!w-10"
            />
          ))}
        </span>
        <span className="order-last min-w-0 basis-full tablet:!order-none tablet:!flex-1 tablet:!basis-0">
          <span className="block text-sm font-semibold text-white tablet:!text-[15px]">
            {SCICON.name} talks are online
          </span>
          <span className="mt-0.5 block text-[13px] leading-snug text-violet-200/80 tablet:!truncate">
            Brian Armstrong, Ginkgo’s Jason Kelly, Renee Wegrzyn and more
          </span>
        </span>
        <span className="ml-auto inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full bg-white px-3 text-[13px] font-semibold text-violet-900 transition-colors group-hover:bg-violet-50">
          <Play className="h-3.5 w-3.5 fill-current" aria-hidden />
          Watch
        </span>
      </Link>
      {/* Beside Watch: on the faces' row on phones, mid-height from tablet up. */}
      <button
        type="button"
        aria-label={`Close ${SCICON.name} talks`}
        onClick={close}
        className="absolute right-2 top-4 flex h-8 w-8 items-center justify-center rounded-full text-violet-200 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white tablet:!right-3 tablet:!top-1/2 tablet:-translate-y-1/2"
      >
        <X className="h-4 w-4" aria-hidden />
      </button>
    </div>
  );
}
