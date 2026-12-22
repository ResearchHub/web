'use client';

import Image from 'next/image';
import toast from 'react-hot-toast';
import { Link2, Play } from 'lucide-react';
import type { SciconSpeaker } from '@/constants/scicon';
import { formatTalkLength } from './formatTalkLength';

interface SciconPlayerProps {
  speaker: SciconSpeaker;
  isPlaying: boolean;
  onPlay: () => void;
}

/**
 * The page's player: a talk's title card until it's played, then YouTube's
 * player in its place, so YouTube loads only for someone who watches. Under
 * it, what the talk is, who gives it, and a link to share.
 */
export function SciconPlayer({ speaker, isPlaying, onPlay }: SciconPlayerProps) {
  const { talk } = speaker;

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/scicon?talk=${speaker.slug}`);
      toast.success('Link copied');
    } catch {
      toast.error('Couldn’t copy the link');
    }
  };

  return (
    <div className="min-w-0">
      <div className="relative aspect-video overflow-hidden rounded-2xl bg-black shadow-2xl shadow-violet-950/60 ring-1 ring-white/10">
        {isPlaying ? (
          <iframe
            key={speaker.slug}
            src={`https://www.youtube-nocookie.com/embed/${talk.youtubeId}?rel=0&autoplay=1`}
            title={`${speaker.name}: ${talk.title}`}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
            className="absolute inset-0 h-full w-full"
          />
        ) : (
          <button
            type="button"
            onClick={onPlay}
            aria-label={`Play ${speaker.name}: ${talk.title}`}
            className="group absolute inset-0 focus-visible:outline-none"
          >
            <Image
              src={`/scicon/cards/${speaker.slug}.jpg`}
              alt=""
              fill
              priority
              sizes="(min-width: 1024px) 680px, 100vw"
              className="object-cover"
            />
            <span className="absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white text-violet-800 shadow-xl transition-transform group-hover:scale-105 group-focus-visible:ring-4 group-focus-visible:ring-white/50">
              <Play className="ml-1 h-7 w-7 fill-current" aria-hidden />
            </span>
          </button>
        )}
      </div>

      <div className="mt-4 flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h2 className="text-lg font-semibold leading-snug text-white">{talk.title}</h2>
          <p className="mt-1 text-sm text-violet-200/80">
            <span className="font-medium text-violet-100">{speaker.name}</span>
            {' · '}
            {formatTalkLength(talk.seconds)}
          </p>
        </div>
        <button
          type="button"
          onClick={copyLink}
          className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-white/10 px-3 text-sm font-medium text-white transition-colors hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
        >
          <Link2 className="h-4 w-4" aria-hidden />
          Copy link
        </button>
      </div>
    </div>
  );
}
