import { Users } from 'lucide-react';
import type { QuestionSignal } from '@/types/topicPool';

function joinPlaces(places: readonly string[]) {
  if (places.length < 2) return places[0] ?? '';
  return `${places.slice(0, -1).join(', ')} and ${places[places.length - 1]}`;
}

/**
 * Why a question is worth asking now: the claim as it is going round, where it is
 * going round, and what evidence there is for it. No single post, no author.
 */
export function Signal({ signal }: { readonly signal: QuestionSignal }) {
  const { claim, places, searchUrl, evidence, askedBefore } = signal;
  return (
    <div className="rounded-2xl border border-gray-300 p-5">
      <b className="block text-[16px] font-semibold leading-6 text-navy">The claim going round</b>
      <p className="mt-2 text-[18px] leading-7 text-gray-800">{claim}</p>
      {places.length > 0 && (
        <p className="mt-2 text-[15px] leading-6 text-gray-600">
          Shared on {joinPlaces(places)} this month
          {searchUrl && (
            <>
              {' · '}
              <a
                href={searchUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-primary-700 hover:underline"
              >
                see for yourself
              </a>
            </>
          )}
        </p>
      )}
      <b className="mt-5 block text-[16px] font-semibold leading-6 text-navy">
        What there is so far
      </b>
      <p className="mt-2 text-[18px] leading-7 text-gray-800">{evidence}</p>
      {askedBefore && askedBefore.count > 1 && (
        <p className="mt-5 flex items-start gap-2 border-t border-gray-200 pt-4 text-[16px] leading-6 text-gray-700">
          <Users className="mt-0.5 h-4 w-4 shrink-0 text-gray-500" aria-hidden />
          <span>
            <b className="font-semibold text-navy">{askedBefore.count} people</b> have asked a
            version of this here since {askedBefore.since}.
          </span>
        </p>
      )}
    </div>
  );
}
