'use client';

import Image from 'next/image';
import { ExternalLink, Play } from 'lucide-react';
import { SCICON, SCICON_TALKS, type SciconSpeaker } from '@/constants/scicon';
import { cn } from '@/utils/styles';
import { formatTalkLength } from './formatTalkLength';

interface SciconTalksProps {
  /** The slug of the speaker whose talk is playing, whose card reads Playing. */
  playing?: string;
  onWatch: (speaker: SciconSpeaker) => void;
}

/**
 * Every talk, by its speaker's portrait, with what it's about and how long it
 * runs; a card plays the talk in the player above.
 */
export function SciconTalks({ playing, onWatch }: SciconTalksProps) {
  return (
    <section className="bg-white">
      <div className="mx-auto max-w-[1200px] px-4 py-12 tablet:!px-8 tablet:!py-16">
        <div className="flex items-end justify-between gap-4">
          <h2 className="text-2xl font-semibold tracking-tight text-gray-900 tablet:!text-3xl">
            Watch the talks
          </h2>
          <a
            href={SCICON.playlistUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center gap-1.5 text-sm font-medium text-violet-700 hover:text-violet-900"
          >
            All on YouTube
            <ExternalLink className="h-3.5 w-3.5" aria-hidden />
          </a>
        </div>

        <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 tablet:!grid-cols-3 lg:!grid-cols-4 lg:!gap-x-6 lg:!gap-y-10">
          {SCICON_TALKS.map((speaker) => {
            const isOn = speaker.slug === playing;
            return (
              <li key={speaker.slug}>
                <button
                  type="button"
                  onClick={() => onWatch(speaker)}
                  className="group flex w-full flex-col text-left focus-visible:outline-none"
                >
                  <span
                    className={cn(
                      'relative block aspect-square w-full overflow-hidden rounded-2xl bg-gray-100 ring-offset-2 transition group-focus-visible:ring-2 group-focus-visible:ring-violet-500',
                      isOn && 'ring-2 ring-violet-500'
                    )}
                  >
                    <Image
                      src={speaker.face}
                      alt=""
                      fill
                      sizes="(min-width: 1024px) 270px, (min-width: 768px) 30vw, 45vw"
                      className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                    <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-full bg-black/70 px-2 py-1 text-xs font-medium tabular-nums text-white">
                      <Play className="h-3 w-3 fill-current" aria-hidden />
                      {isOn ? 'Playing' : formatTalkLength(speaker.talk.seconds)}
                    </span>
                  </span>
                  <span className="mt-3 text-[15px] font-semibold leading-snug text-gray-900 group-hover:text-violet-800">
                    {speaker.talk.title}
                  </span>
                  <span className="mt-1.5 text-[13px] font-medium leading-snug text-gray-700">
                    {speaker.name}
                  </span>
                  <span className="mt-0.5 text-[13px] leading-snug text-gray-500">
                    {speaker.role}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
