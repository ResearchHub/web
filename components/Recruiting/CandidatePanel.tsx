'use client';

import { useEffect, useId, useRef, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight, ExternalLink, Trash2, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import type { FindEmailOutcome } from '@/hooks/useRecruitingList';
import type { RecruitingPerson, RecruitingPersonFeedbackChange } from '@/types/recruiting';
import { PageButton } from './CandidateListToolbar';
import { experienceText, SECTOR_LABELS } from './filters/filterFormat';
import { PersonEmail } from './PersonEmail';
import { PersonFeedback } from './PersonFeedback';
import { countryName, formatCount, safeWebUrl } from './personFormat';
import { ReasonPlaceholder } from './ReasonPlaceholder';

interface CandidatePanelProps {
  readonly person: RecruitingPerson;
  /** Changes each time the panel is opened, rather than stepped to the next person. */
  readonly openings: number;
  /** "3 of 25": where they are in the list as it is ordered now. */
  readonly position: string;
  /** Null at the ends of the list. */
  readonly onPrevious: (() => void) | null;
  readonly onNext: (() => void) | null;
  readonly onClose: () => void;
  readonly onRemove: (person: RecruitingPerson) => void;
  readonly onFindEmail: (openalexId: string) => Promise<FindEmailOutcome>;
  readonly onSaveFeedback: (
    openalexId: string,
    change: RecruitingPersonFeedbackChange
  ) => Promise<boolean>;
  /** Escape belongs to something above the panel (the remove dialog). */
  readonly escapeSuspended: boolean;
}

/**
 * One person, over the cards and the chat (the whole screen on a phone): who
 * they are, with the arrows to the people before and after them, their
 * numbers, why the agent picked them, the papers the API has for them, their
 * email (a lookup the pass allows), and their profiles. Under what scrolls,
 * and always in view, is the recruiter's own feedback on the person (for the
 * ResearchHub team; it changes nothing on the list). Not a route and not
 * modal. Focus moves to the panel when it opens; Escape or the close button
 * closes it, and the caller hands focus back to their card.
 */
export function CandidatePanel({
  person,
  openings,
  position,
  onPrevious,
  onNext,
  onClose,
  onRemove,
  onFindEmail,
  onSaveFeedback,
  escapeSuspended,
}: CandidatePanelProps) {
  const titleId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeRef.current?.focus();
  }, [openings]);

  const bodyRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    bodyRef.current?.scrollTo({ top: 0 });
  }, [person.openalexId]);

  useEffect(() => {
    if (escapeSuspended) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      // A menu or popover above the page closes itself first.
      const target = event.target as Element | null;
      if (target?.closest?.('[data-radix-popper-content-wrapper]')) return;
      event.preventDefault();
      onClose();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [escapeSuspended, onClose]);

  const place = [person.institution, countryName(person.country)].filter(Boolean).join(' · ');
  const career = [
    person.sector ? SECTOR_LABELS[person.sector] : null,
    experienceText(person.experienceYears, person.firstPaperYear),
  ]
    .filter(Boolean)
    .join(' · ');
  const morePapers = person.matchedPapersCount - person.keyPapers.length;
  const linkedinUrl = safeWebUrl(person.linkedinUrl);
  const linkedinSource = safeWebUrl(person.linkedinSourceUrl);

  return (
    <section
      role="dialog"
      aria-modal="false"
      aria-labelledby={titleId}
      className="fixed inset-0 z-40 flex flex-col bg-white workspace-fade-in tablet:absolute tablet:left-auto tablet:z-30 tablet:w-[640px] tablet:max-w-full tablet:border-l tablet:border-gray-200 tablet:shadow-xl"
    >
      <header className="flex items-start gap-3 border-b border-gray-200 px-5 py-4">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
            Rank {person.rank ?? '–'}
          </p>
          <h2 id={titleId} className="mt-0.5 text-lg font-semibold leading-snug text-gray-900">
            {person.name}
          </h2>
          {place && <p className="mt-0.5 text-sm text-gray-600">{place}</p>}
          {career && <p className="mt-0.5 text-xs text-gray-500">{career}</p>}
        </div>
        <div className="-mr-1.5 flex shrink-0 items-center">
          <span className="mr-1 text-xs tabular-nums text-gray-500" aria-live="polite">
            <span className="sr-only">{person.name}, </span>
            {position}
          </span>
          <PageButton label="Previous person" onClick={onPrevious}>
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </PageButton>
          <PageButton label="Next person" onClick={onNext}>
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </PageButton>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close"
            title="Close (Esc)"
            className="ml-1 flex h-8 w-8 items-center justify-center rounded-lg text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </header>

      <div ref={bodyRef} className="min-h-0 flex-1 space-y-6 overflow-y-auto px-5 py-5">
        <dl className="grid grid-cols-3 gap-2">
          <Metric label="h-index" value={formatCount(person.hIndex)} />
          <Metric label="Works" value={formatCount(person.worksCount)} />
          <Metric label="Citations" value={formatCount(person.citedByCount)} />
        </dl>

        <PanelSection title="Why they fit">
          <div aria-live="polite">
            {person.reasonPending ? (
              <ReasonPlaceholder className="pt-1" />
            ) : (
              <p className="whitespace-pre-line text-sm leading-relaxed text-gray-700">
                {person.reason || 'No reason given.'}
              </p>
            )}
          </div>
        </PanelSection>

        <PanelSection title="Papers">
          {person.keyPapers.length === 0 ? (
            <p className="text-sm text-gray-500">No papers listed.</p>
          ) : (
            <ul className="space-y-3">
              {person.keyPapers.map((paper, index) => (
                <li key={`${paper.url}-${index}`} className="text-sm">
                  {paper.url ? (
                    <a
                      href={paper.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded font-medium leading-snug text-primary-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                    >
                      {paper.title || 'Untitled paper'}
                    </a>
                  ) : (
                    <span className="font-medium leading-snug text-gray-800">
                      {paper.title || 'Untitled paper'}
                    </span>
                  )}
                  {(paper.venue || paper.year != null) && (
                    <p className="mt-0.5 text-xs text-gray-500">
                      {[paper.venue, paper.year]
                        .filter((part) => part != null && part !== '')
                        .join(' · ')}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
          {morePapers > 0 && (
            <p className="mt-3 text-xs text-gray-500">
              {morePapers} more matching {morePapers === 1 ? 'paper' : 'papers'} not shown.
            </p>
          )}
        </PanelSection>

        <PanelSection title="Email and LinkedIn">
          <PersonEmail key={person.openalexId} person={person} onFindEmail={onFindEmail} />
        </PanelSection>

        <PanelSection title="Profiles">
          <ul className="space-y-1.5 text-sm">
            <li>
              <ProfileLink href={person.openalexUrl}>OpenAlex profile</ProfileLink>
            </li>
            {person.orcidUrl && (
              <li>
                <ProfileLink href={person.orcidUrl}>ORCID {person.orcid}</ProfileLink>
              </li>
            )}
            {linkedinUrl && (
              <li>
                <ProfileLink href={linkedinUrl}>LinkedIn</ProfileLink>
                <p className="mt-0.5 text-xs text-gray-500">
                  {linkedinSource ? (
                    <>
                      Linked from{' '}
                      <a
                        href={linkedinSource}
                        target="_blank"
                        rel="noopener noreferrer nofollow"
                        className="rounded text-primary-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                      >
                        their page
                      </a>
                    </>
                  ) : (
                    'Likely match, from a web search result naming them'
                  )}
                </p>
              </li>
            )}
          </ul>
        </PanelSection>
      </div>

      <section aria-label="Your feedback" className="border-t border-gray-200 px-5 pb-1 pt-3">
        <PersonFeedback key={person.openalexId} person={person} onSave={onSaveFeedback} />
      </section>

      <footer className="border-t border-gray-200 px-5 py-3">
        <Button
          variant="outlined"
          size="sm"
          onClick={() => onRemove(person)}
          className="gap-1.5 text-red-600 hover:bg-red-50 hover:text-red-700"
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
          Remove from list
        </Button>
      </footer>
    </section>
  );
}

function Metric({ label, value }: { readonly label: string; readonly value: string }) {
  return (
    <div className="rounded-lg border border-gray-200 px-3 py-2">
      <dt className="text-xs text-gray-500">{label}</dt>
      <dd className="mt-0.5 text-base font-semibold tabular-nums text-gray-900">{value}</dd>
    </div>
  );
}

function PanelSection({
  title,
  children,
}: {
  readonly title: string;
  readonly children: ReactNode;
}) {
  return (
    <section>
      <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">{title}</h3>
      {children}
    </section>
  );
}

function ProfileLink({ href, children }: { readonly href: string; readonly children: ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1.5 rounded text-primary-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
    >
      {children}
      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
    </a>
  );
}
