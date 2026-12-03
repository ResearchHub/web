'use client';

import { useState, type ReactNode } from 'react';
import { ExternalLink, Loader2, Lock, Mail, MailSearch, MoreHorizontal, X } from 'lucide-react';
import { Checkbox } from '@/components/ui/form/Checkbox';
import { BaseMenu, BaseMenuItem } from '@/components/ui/form/BaseMenu';
import { Skeleton } from '@/components/ui/Skeleton';
import type {
  RecruitingPaper,
  RecruitingPerson,
  RecruitingPersonFeedbackChange,
} from '@/types/recruiting';
import { cn } from '@/utils/styles';
import { SECTOR_LABELS } from './filters/filterFormat';
import { PersonVerdict } from './PersonFeedback';
import { careerText, countryName, impactText, isEmailAddress, safeWebUrl } from './personFormat';
import { ReasonPlaceholder } from './ReasonPlaceholder';

/** What a card can do. */
export interface CandidateCardActions {
  /** The person whose panel is open. */
  readonly openId: string | null;
  readonly onOpen: (person: RecruitingPerson) => void;
  readonly checkedIds: ReadonlySet<string>;
  readonly onCheck: (person: RecruitingPerson, checked: boolean) => void;
  readonly onRemove: (person: RecruitingPerson) => void;
  readonly onFindEmail: (person: RecruitingPerson) => void;
  /** Saves the recruiter's verdict on a person, for the ResearchHub team; false when it could not. */
  readonly onSaveFeedback: (
    openalexId: string,
    change: RecruitingPersonFeedbackChange
  ) => Promise<boolean>;
  /** Email lookup needs the pass; `onFindEmail` then offers it. */
  readonly emailLocked: boolean;
}

interface CandidateCardsProps {
  readonly people: readonly RecruitingPerson[];
  readonly actions: CandidateCardActions;
}

/** Papers a card shows before "Show all". */
const PAPERS_SHOWN = 2;

const LINK =
  'relative z-10 rounded text-primary-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500';

const ICON_BUTTON =
  'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500';

/**
 * One card per person: a checkbox, who they are, then labelled rows, with
 * what can be done about them at the top right, the recruiter's verdict (for
 * the ResearchHub team) among it. A click anywhere on a card opens the
 * person's panel: the button that is the name covers it. On a phone the labels
 * stand above their values and the verdict sits at the card's foot.
 */
export function CandidateCards({ people, actions }: CandidateCardsProps) {
  return (
    <ul className="divide-y divide-gray-200 border-b border-gray-200">
      {people.map((person) => (
        <CandidateCard key={person.openalexId} person={person} actions={actions} />
      ))}
    </ul>
  );
}

function CandidateCard({
  person,
  actions,
}: {
  readonly person: RecruitingPerson;
  readonly actions: CandidateCardActions;
}) {
  const open = actions.openId === person.openalexId;
  const checked = actions.checkedIds.has(person.openalexId);
  const location = [
    countryName(person.country),
    person.sector ? SECTOR_LABELS[person.sector] : null,
  ]
    .filter(Boolean)
    .join(' · ');
  const career = careerText(person);
  const impact = impactText(person);

  return (
    <li
      className={cn(
        'relative isolate flex cursor-pointer gap-3 bg-white px-4 py-4 text-sm transition-colors tablet:px-5',
        open || checked ? 'bg-primary-50/50' : 'hover:bg-gray-50'
      )}
    >
      {/* The label makes the target finger-sized around the box. */}
      <label className="relative z-10 -m-2 flex h-fit cursor-pointer p-2 pt-2.5">
        <Checkbox
          checked={checked}
          onCheckedChange={(on) => actions.onCheck(person, on)}
          aria-label={`Select ${person.name}`}
        />
      </label>

      <div className="min-w-0 flex-1">
        <div className="flex items-start gap-2">
          <div className="min-w-0 flex-1">
            <p className="break-words">
              <PersonName person={person} open={open} onOpen={actions.onOpen} />
              {person.rank != null && (
                <span className="ml-1.5 text-xs tabular-nums text-gray-500">
                  <span aria-hidden="true">#{person.rank}</span>
                  <span className="sr-only">Rank {person.rank}</span>
                </span>
              )}
            </p>
            {person.institution && (
              <p className="mt-0.5 break-words text-gray-800">{person.institution}</p>
            )}
            {location && <p className="mt-0.5 text-xs text-gray-500">{location}</p>}
          </div>
          <CardActions person={person} actions={actions} />
        </div>

        <dl className="mt-3 space-y-2">
          {person.reasonPending && (
            <CardRow label="Fit">
              <ReasonPlaceholder className="pt-0.5" />
            </CardRow>
          )}
          {!person.reasonPending && person.reason && (
            <CardRow label="Fit">
              <p className="whitespace-pre-line break-words">{person.reason}</p>
            </CardRow>
          )}
          {person.keyPapers.length > 0 && (
            <CardRow label="Papers">
              <CardPapers person={person} />
            </CardRow>
          )}
          {career && <CardRow label="Experience">{career}</CardRow>}
          {impact && <CardRow label="Impact">{impact}</CardRow>}
          {person.emailStatus !== 'none' && (
            <CardRow label="Email">
              <CardEmail person={person} />
            </CardRow>
          )}
        </dl>
        <div className="relative z-10 -mb-1 mt-2 flex justify-end tablet:hidden">
          <PersonVerdict person={person} onSave={actions.onSaveFeedback} />
        </div>
      </div>
    </li>
  );
}

function CardRow({ label, children }: { readonly label: string; readonly children: ReactNode }) {
  return (
    <div className="tablet:flex tablet:gap-4">
      <dt className="text-xs font-semibold text-gray-900 tablet:w-20 tablet:shrink-0 tablet:pt-px tablet:text-right tablet:text-[13px]">
        {label}
      </dt>
      <dd className="mt-0.5 min-w-0 flex-1 text-gray-700 tablet:mt-0">{children}</dd>
    </div>
  );
}

/** The person's name: the button that opens their panel. */
function PersonName({
  person,
  open,
  onOpen,
}: {
  readonly person: RecruitingPerson;
  readonly open: boolean;
  readonly onOpen: (person: RecruitingPerson) => void;
}) {
  return (
    <button
      type="button"
      data-row-open={person.openalexId}
      onClick={() => onOpen(person)}
      aria-haspopup="dialog"
      aria-expanded={open}
      // Its hit area is the whole card; the card's own controls sit above it.
      className={cn(
        LINK,
        "static text-left text-[15px] font-semibold after:absolute after:inset-0 after:content-['']"
      )}
    >
      {person.name}
    </button>
  );
}

function CardActions({
  person,
  actions,
}: {
  readonly person: RecruitingPerson;
  readonly actions: CandidateCardActions;
}) {
  return (
    <div className="relative z-10 -mr-1.5 -mt-1 flex shrink-0 items-center gap-0.5">
      <EmailAction
        person={person}
        locked={actions.emailLocked}
        onFind={() => actions.onFindEmail(person)}
      />
      {/* On a phone the thumbs sit under the card instead, leaving the name its room. */}
      <div className="hidden tablet:flex">
        <PersonVerdict person={person} onSave={actions.onSaveFeedback} />
      </div>
      <button
        type="button"
        aria-label={`Remove ${person.name} from the list`}
        title="Remove from list"
        onClick={() => actions.onRemove(person)}
        className={cn(ICON_BUTTON, 'hover:bg-red-50 hover:text-red-600')}
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </button>
      <ProfilesMenu person={person} />
    </div>
  );
}

const EMAIL_ACTION =
  'flex h-8 shrink-0 items-center gap-1.5 rounded-lg px-2 text-xs font-medium text-gray-700 transition-colors hover:bg-gray-100 hover:text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500';

/** Finds the person's email, then writes to it. */
function EmailAction({
  person,
  locked,
  onFind,
}: {
  readonly person: RecruitingPerson;
  readonly locked: boolean;
  readonly onFind: () => void;
}) {
  if (person.emailStatus === 'found') {
    // An address that is not one to write to shows in the card's Email row only.
    if (!isEmailAddress(person.email)) return null;
    return (
      <a
        href={`mailto:${person.email}`}
        aria-label={`Email ${person.name}`}
        title={person.email}
        className={EMAIL_ACTION}
      >
        <Mail className="h-4 w-4" aria-hidden="true" />
        <span className="hidden tablet:inline">Email</span>
      </a>
    );
  }
  const searching = person.emailStatus === 'searching';
  const Icon = locked ? Lock : MailSearch;
  return (
    <button
      type="button"
      // Not `disabled` while it looks: that would drop the keyboard's focus.
      aria-disabled={searching}
      aria-label={
        searching
          ? `Looking for ${person.name}’s email`
          : `Find ${person.name}’s email and LinkedIn`
      }
      title={locked ? 'Email and LinkedIn lookup comes with the pass' : 'Find email and LinkedIn'}
      onClick={() => {
        if (!searching) onFind();
      }}
      className={cn(EMAIL_ACTION, searching && 'cursor-default opacity-60')}
    >
      {searching ? (
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
      ) : (
        <Icon className={locked ? 'h-3.5 w-3.5' : 'h-4 w-4'} aria-hidden="true" />
      )}
      <span className="hidden tablet:inline">{searching ? 'Looking…' : 'Find email'}</span>
    </button>
  );
}

/** The person's pages elsewhere. */
function ProfilesMenu({ person }: { readonly person: RecruitingPerson }) {
  const profiles = [
    { label: 'OpenAlex profile', url: person.openalexUrl },
    { label: 'ORCID profile', url: person.orcidUrl },
    { label: 'LinkedIn profile', url: safeWebUrl(person.linkedinUrl) },
  ].filter((profile) => profile.url);
  if (profiles.length === 0) return null;
  return (
    <BaseMenu
      align="end"
      className="w-48 p-1"
      trigger={
        <button
          type="button"
          aria-label={`More about ${person.name}`}
          title="More"
          className={cn(ICON_BUTTON, 'data-[state=open]:bg-gray-100')}
        >
          <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
        </button>
      }
    >
      {profiles.map((profile) => (
        <BaseMenuItem
          key={profile.label}
          asChild
          className="cursor-pointer justify-between gap-2 text-gray-700"
        >
          <a href={profile.url} target="_blank" rel="noopener noreferrer">
            {profile.label}
            <ExternalLink className="h-3.5 w-3.5 text-gray-400" aria-hidden="true" />
          </a>
        </BaseMenuItem>
      ))}
    </BaseMenu>
  );
}

/** The first papers, the rest on request, and how many more matched than the page was sent. */
function CardPapers({ person }: { readonly person: RecruitingPerson }) {
  const [all, setAll] = useState(false);
  const papers = all ? person.keyPapers : person.keyPapers.slice(0, PAPERS_SHOWN);
  const hidden = person.keyPapers.length - papers.length;
  const unsent = person.matchedPapersCount - person.keyPapers.length;
  return (
    <>
      <ul className="space-y-1">
        {papers.map((paper, index) => (
          <li key={`${paper.url}-${index}`} className="break-words leading-snug">
            <PaperTitle paper={paper} />
            {paper.year != null && (
              <span className="ml-1.5 text-xs tabular-nums text-gray-500">{paper.year}</span>
            )}
          </li>
        ))}
      </ul>
      {(hidden > 0 || unsent > 0) && (
        <p className="mt-1 flex flex-wrap gap-x-3 text-xs text-gray-500">
          {hidden > 0 && (
            <button type="button" onClick={() => setAll(true)} className={cn(LINK, 'font-medium')}>
              Show all ({person.keyPapers.length})
            </button>
          )}
          {unsent > 0 && <span>+ {unsent} more matched</span>}
        </p>
      )}
    </>
  );
}

function PaperTitle({ paper }: { readonly paper: RecruitingPaper }) {
  const text = paper.title || 'Untitled paper';
  if (!paper.url) return <span>{text}</span>;
  return (
    <a href={paper.url} target="_blank" rel="noopener noreferrer" className={LINK}>
      {text}
    </a>
  );
}

/** Where a lookup stands: the address, that it is looking, or that it found nothing. */
function CardEmail({ person }: { readonly person: RecruitingPerson }) {
  if (person.emailStatus === 'found' && person.email) {
    return isEmailAddress(person.email) ? (
      <a href={`mailto:${person.email}`} className={cn(LINK, 'break-all')}>
        {person.email}
      </a>
    ) : (
      <span className="break-all">{person.email}</span>
    );
  }
  return (
    <span className="text-gray-500">
      {person.emailStatus === 'searching' ? 'Looking…' : 'No public email found'}
    </span>
  );
}

/** The cards' bones while the list loads. */
export function CandidateCardsSkeleton({ cards = 6 }: { readonly cards?: number }) {
  return (
    <div className="divide-y divide-gray-200" aria-hidden="true">
      {Array.from({ length: cards }, (_, index) => (
        <div key={index} className="flex gap-3 px-4 py-4 tablet:px-5">
          <Skeleton className="mt-0.5 h-4 w-4 shrink-0" />
          <div className="min-w-0 flex-1 space-y-1.5">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-3.5 w-56 max-w-full" />
            <div className="space-y-1.5 pt-2 tablet:pl-24">
              <Skeleton className="h-3.5 w-full" />
              <Skeleton className="h-3.5 w-4/5" />
              <Skeleton className="h-3.5 w-3/5" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
