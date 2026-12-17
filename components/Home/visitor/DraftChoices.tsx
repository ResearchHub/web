'use client';

import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faOrcid } from '@fortawesome/free-brands-svg-icons';
import { Check } from 'lucide-react';
import { cn } from '@/utils/styles';
import { ORCID, PRIVACY, PRIVACY_LABEL, type Privacy } from './content';
import { useVisitor } from './side';

/**
 * A scientist's first screen, in the square between their sentence and the
 * button: connect ORCID (a choice, carried out after they sign in) and who
 * will see the proposal, private unless they say otherwise. Both go to the
 * workspace with the sentence.
 */
export function DraftChoices({
  connectOrcid,
  onConnectOrcid,
  privacy,
  onPrivacy,
}: {
  readonly connectOrcid: boolean;
  readonly onConnectOrcid: (connect: boolean) => void;
  readonly privacy: Privacy;
  readonly onPrivacy: (privacy: Privacy) => void;
}) {
  const { tone } = useVisitor();
  return (
    // One line on a phone: where the square is short, the switch drops its icons (and on a short phone, ORCID's).
    <div className="mt-[4cqmin] flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-[13px] font-medium tablet:text-[14px] [@media(max-width:767px)_and_(max-height:720px)]:mt-[3cqmin] [@media(max-width:767px)_and_(max-height:720px)]:gap-x-2 [@media(max-width:767px)_and_(max-height:720px)]:text-[12px]">
      <label title={ORCID.why} className="group flex cursor-pointer items-center gap-2">
        <input
          type="checkbox"
          checked={connectOrcid}
          onChange={(event) => onConnectOrcid(event.target.checked)}
          className="peer sr-only"
        />
        <span
          aria-hidden
          className={cn(
            'flex h-4 w-4 shrink-0 items-center justify-center border-2 border-white transition-colors peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-white',
            connectOrcid ? 'bg-white' : 'group-hover:bg-white/20'
          )}
        >
          {connectOrcid && <Check className={cn('h-3 w-3', tone.ink)} strokeWidth={3.5} />}
        </span>
        <FontAwesomeIcon
          icon={faOrcid}
          aria-hidden
          className="h-4 w-4 [@media(max-width:767px)_and_(max-height:720px)]:hidden"
        />
        <span>
          <span className="[@media(max-width:767px)_and_(max-height:720px)]:hidden">
            {ORCID.verb}{' '}
          </span>
          {ORCID.name}
        </span>
      </label>
      <div role="radiogroup" aria-label={PRIVACY_LABEL} className="flex bg-white/15 p-0.5">
        {PRIVACY.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={id === privacy}
            onClick={() => onPrivacy(id)}
            className={cn(
              'flex h-7 items-center gap-1.5 px-2.5 transition-colors [@media(max-width:767px)_and_(max-height:720px)]:h-6 [@media(max-width:767px)_and_(max-height:720px)]:px-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white',
              id === privacy ? cn('bg-white', tone.ink) : 'text-white hover:bg-white/10'
            )}
          >
            {Icon && (
              <Icon
                aria-hidden
                className="h-3.5 w-3.5 [@media(max-width:767px)_and_(max-height:720px)]:hidden [@container_(max-height:309px)_and_(max-width:439px)]:hidden"
                strokeWidth={2.25}
              />
            )}
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}
