'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { Check, Copy, ExternalLink, Loader2, Lock, Mail } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { budgetSpentNotice } from '@/components/AgentChat/chatNotices';
import { Button } from '@/components/ui/Button';
import type { FindEmailOutcome } from '@/hooks/useRecruitingList';
import { useResearchAI } from '@/hooks/useResearchAI';
import type { RecruitingPerson } from '@/types/recruiting';
import { useRecruitingPass } from './pass/RecruitingPassContext';
import { isEmailAddress, safeWebUrl } from './personFormat';

interface PersonEmailProps {
  readonly person: RecruitingPerson;
  readonly onFindEmail: (openalexId: string) => Promise<FindEmailOutcome>;
}

const LINK =
  'rounded text-primary-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500';

/**
 * The panel's email: a lookup the pass allows, run in the background. Shows
 * what it found (with where), that it found nothing, or that it is looking.
 * Without the pass the button is locked and the pass is offered instead.
 * Mounted per person, so a message about one is not shown for the next.
 */
export function PersonEmail({ person, onFindEmail }: PersonEmailProps) {
  const { plan, openUpgrade, recheckPlan } = useRecruitingPass();
  const researchAI = useResearchAI(false);
  const [message, setMessage] = useState<string | null>(null);
  const [requesting, setRequesting] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  // Unknown plan: the button is offered, and the server's answer decides.
  const locked = plan != null && !plan.extended;
  const status = person.emailStatus;

  const find = async () => {
    setMessage(null);
    setRequesting(true);
    const outcome = await onFindEmail(person.openalexId);
    setRequesting(false);
    if (outcome.ok) return;
    switch (outcome.reason) {
      case 'pass_required':
        // The plan on screen was out of date (a pass that just ended, say).
        void recheckPlan();
        openUpgrade();
        return;
      case 'limit':
        setMessage(budgetSpentNotice(researchAI.budget?.resets_at ?? null).text);
        void researchAI.refreshBudget(true);
        return;
      case 'busy':
        setMessage('Several email lookups are already running. Try again when one finishes.');
        return;
      case 'not_found':
        setMessage('They’re no longer on this list.');
        return;
      default:
        setMessage('Couldn’t start the email lookup. Please try again.');
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(person.email);
      setCopied(true);
    } catch {
      toast.error('Couldn’t copy the address.');
    }
  };

  const lockedNote = (
    <p className="mt-2 text-xs text-gray-500">
      Email lookup comes with the pass.{' '}
      <button
        type="button"
        onClick={openUpgrade}
        className="rounded font-medium text-primary-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
      >
        See the pass
      </button>
    </p>
  );

  let body: ReactNode;
  if (status === 'found' && person.email) {
    const source = safeWebUrl(person.emailSourceUrl);
    body = (
      <>
        <div className="flex items-center gap-1">
          {isEmailAddress(person.email) ? (
            <a href={`mailto:${person.email}`} className={`${LINK} break-all text-sm font-medium`}>
              {person.email}
            </a>
          ) : (
            <span className="break-all text-sm font-medium text-gray-900">{person.email}</span>
          )}
          <button
            type="button"
            onClick={() => void copy()}
            aria-label={copied ? 'Copied' : 'Copy email address'}
            title={copied ? 'Copied' : 'Copy email address'}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
          >
            {copied ? (
              <Check className="h-4 w-4 text-green-600" aria-hidden="true" />
            ) : (
              <Copy className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
          <span className="sr-only" aria-live="polite">
            {copied ? 'Copied' : ''}
          </span>
        </div>
        <p className="mt-1 text-xs text-gray-500">
          Found on the public web
          {source && (
            <>
              {' · '}
              <a
                href={source}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className={`${LINK} inline-flex items-center gap-1`}
              >
                Source
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            </>
          )}
        </p>
      </>
    );
  } else if (status === 'searching' || requesting) {
    body = (
      <p className="flex items-center gap-2 text-sm text-gray-600">
        <Loader2 className="h-4 w-4 animate-spin text-gray-400" aria-hidden="true" />
        Looking…
      </p>
    );
  } else if (status === 'not_found') {
    body = (
      <>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <p className="text-sm text-gray-600">No public email found.</p>
          {!locked && (
            <Button variant="ghost" size="sm" onClick={() => void find()} className="-ml-1 px-2">
              Try again
            </Button>
          )}
        </div>
        {locked && lockedNote}
      </>
    );
  } else if (locked) {
    body = (
      <>
        <Button variant="outlined" size="sm" disabled className="gap-1.5">
          <Lock className="h-3.5 w-3.5" aria-hidden="true" />
          Find email
        </Button>
        {lockedNote}
      </>
    );
  } else {
    body = (
      <Button variant="outlined" size="sm" onClick={() => void find()} className="gap-1.5">
        <Mail className="h-4 w-4" aria-hidden="true" />
        Find email
      </Button>
    );
  }

  return (
    <div aria-live="polite">
      {body}
      {message && (
        <p role="alert" className="mt-2 text-xs text-red-600">
          {message}
        </p>
      )}
    </div>
  );
}
