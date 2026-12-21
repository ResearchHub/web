'use client';

import { useRef, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { CalendarDays, MapPin } from 'lucide-react';
import { SCICON, SCICON_TALKS, type SciconSpeaker } from '@/constants/scicon';
import AnalyticsService, { LogEvent } from '@/services/analytics.service';
import { formatDate } from '@/utils/date';
import { SciconPlayer } from './SciconPlayer';
import { SciconTalks } from './SciconTalks';
import { SciconAbout } from './SciconAbout';

const FACTS = [
  { icon: CalendarDays, text: formatDate(SCICON.date, 'MMMM D, YYYY') },
  { icon: MapPin, text: SCICON.city },
];

/**
 * /scicon: a dark violet hero, in the event's own colours, with what SciCon is
 * beside a player; then every talk, and more about SciCon. The talk in the
 * player is in the address (?talk=), so it can be shared; without one the
 * first talk waits there.
 */
export function SciconLanding() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const speaker =
    SCICON_TALKS.find((item) => item.slug === searchParams.get('talk')) ?? SCICON_TALKS[0];
  const [isPlaying, setIsPlaying] = useState(false);
  const playerRef = useRef<HTMLDivElement>(null);

  const play = (next: SciconSpeaker, from: 'player' | 'card') => {
    setIsPlaying(true);
    void AnalyticsService.logEvent(LogEvent.SCICON_TALK_PLAYED, { talk: next.slug, from });
    if (from === 'card') {
      router.replace(`${pathname}?talk=${next.slug}`, { scroll: false });
      playerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <>
      <section className="relative isolate overflow-hidden bg-gradient-to-b from-violet-950 via-indigo-950 to-navy">
        {/* Stage light from over the title, as on the event's own title card. */}
        <div
          aria-hidden
          className="pointer-events-none absolute -top-40 left-1/2 -z-10 h-[520px] w-[900px] -translate-x-1/2 rounded-full bg-violet-500/25 blur-3xl"
        />
        <div className="mx-auto grid max-w-[1200px] grid-cols-1 gap-8 px-4 pb-12 pt-[calc(var(--top-bar-height)+2rem)] tablet:!px-8 tablet:!pb-16 tablet:!pt-[calc(var(--top-bar-height)+3rem)] lg:!grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:!gap-12">
          <div className="lg:!pt-6">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-violet-300">
              {SCICON.host} presents
            </p>
            <h1 className="mt-3 text-4xl font-semibold tracking-tight text-white tablet:!text-6xl">
              {SCICON.name}
            </h1>
            <p className="mt-2 text-lg font-medium text-violet-200 tablet:!text-xl">
              {SCICON.theme}
            </p>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-violet-100/80">
              The Director of the NIH, the CEOs of Coinbase and Ginkgo Bioworks, and the people
              rebuilding how research is funded, reviewed and shared, on one stage.
            </p>
            <ul className="mt-5 flex flex-wrap gap-2 text-sm text-violet-100">
              {FACTS.map(({ icon: Icon, text }) => (
                <li
                  key={text}
                  className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1"
                >
                  <Icon className="h-4 w-4 text-violet-300" aria-hidden />
                  {text}
                </li>
              ))}
            </ul>
          </div>

          <div ref={playerRef} className="scroll-mt-24">
            <SciconPlayer
              speaker={speaker}
              isPlaying={isPlaying}
              onPlay={() => play(speaker, 'player')}
            />
          </div>
        </div>
      </section>

      <SciconTalks
        playing={isPlaying ? speaker.slug : undefined}
        onWatch={(next) => play(next, 'card')}
      />
      <SciconAbout />
    </>
  );
}
