'use client';

import type { MouseEvent, ReactNode } from 'react';
import { X } from 'lucide-react';
import { Skeleton } from '@/components/ui/Skeleton';
import type { RecruitingPerson, RecruitingPersonFeedbackChange } from '@/types/recruiting';
import { cn } from '@/utils/styles';
import { PersonVerdict } from './PersonFeedback';
import { countryName, isEmailAddress, safeWebUrl } from './personFormat';
import { ReasonPlaceholder } from './ReasonPlaceholder';

interface CandidateTableProps {
  /** Best fit first. */
  readonly people: RecruitingPerson[];
  /** The person whose panel is open. */
  readonly selectedId?: string | null;
  /**
   * Opens a person's panel. Without it (and `onRemove`) the table is read-only,
   * as the landing page's example shows it: no panel, no removal, and profile
   * links shown as plain labels.
   */
  readonly onSelect?: (person: RecruitingPerson, trigger: HTMLElement) => void;
  readonly onRemove?: (person: RecruitingPerson) => void;
  /**
   * Saves the recruiter's verdict on a person, for the ResearchHub team. With
   * it each row ends in the two thumbs; resolves false when it could not save.
   */
  readonly onSaveFeedback?: (
    openalexId: string,
    change: RecruitingPersonFeedbackChange
  ) => Promise<boolean>;
}

const TH =
  'sticky top-0 z-10 border-b border-gray-200 bg-gray-50 px-2.5 py-2 text-left text-xs font-semibold uppercase tracking-wide text-gray-500';
const TD = 'border-b border-gray-100 px-2.5 py-2.5 align-top';

/** Stops a click on a link or button inside a row from also opening the row. */
const stop = (event: MouseEvent) => event.stopPropagation();

/** The Email column shows once anyone on the list has had a lookup. */
const hasEmailColumn = (people: RecruitingPerson[]): boolean =>
  people.some((person) => person.emailStatus !== 'none');

/** The least width the table keeps, by which of its optional columns show. */
const tableMinWidth = (withEmail: boolean, withFeedback: boolean): string => {
  if (withEmail) return withFeedback ? 'min-w-[1024px]' : 'min-w-[940px]';
  return withFeedback ? 'min-w-[944px]' : 'min-w-[860px]';
};

/** Papers past the first one, for a phone row's "+N more". */
const morePapers = (person: RecruitingPerson): number =>
  Math.max(person.matchedPapersCount, person.keyPapers.length) - 1;

/**
 * One person per row, in the agent's order, with fixed columns and no sort or
 * filter. A row opens the person's panel; its name is the keyboard way in.
 * From the tablet width up it is a table that scrolls inside its own pane
 * under a sticky header; on a phone each person is a stacked row instead.
 */
export function CandidateTable(props: CandidateTableProps) {
  return (
    <>
      <CandidateRows {...props} />
      <CandidateGrid {...props} />
    </>
  );
}

/**
 * The table. Fixed layout, so the columns keep the widths given here whatever
 * the content: "Why they fit" takes what the others leave, and is the widest
 * text column from a pane of about 880px (a 1280px window) up. Once anyone
 * has an email (or a lookup running) the last column becomes "Contact": the
 * address above the profile links, in one column rather than two, so "Why
 * they fit" gives up as little room as it can and stays the widest text column
 * at a 1440px window with the chat docked beside it. The recruiter's own
 * verdict, where it can be given, is the last column before the remove control.
 */
function CandidateGrid({
  people,
  selectedId = null,
  onSelect,
  onRemove,
  onSaveFeedback,
}: CandidateTableProps) {
  const readOnly = onSelect == null;
  const withEmail = hasEmailColumn(people);
  const withFeedback = onSaveFeedback != null;
  return (
    <table
      className={cn(
        'hidden w-full table-fixed border-separate border-spacing-0 text-sm tablet:table',
        tableMinWidth(withEmail, withFeedback)
      )}
    >
      <colgroup>
        <col className="w-10" />
        <col className="w-[128px]" />
        <col className="w-[140px]" />
        <col className="w-[104px]" />
        <col />
        <col className="w-[15%]" />
        {/* Last column when there is no remove control: room before the edge. */}
        <col className={withEmail ? 'w-[172px]' : onRemove ? 'w-[72px]' : 'w-[88px]'} />
        {withFeedback && <col className="w-[84px]" />}
        {onRemove && <col className="w-10" />}
      </colgroup>
      <thead>
        <tr>
          <th scope="col" className={cn(TH, 'text-right')}>
            <span aria-hidden="true">#</span>
            <span className="sr-only">Rank</span>
          </th>
          <th scope="col" className={TH}>
            Name
          </th>
          <th scope="col" className={TH}>
            Institution
          </th>
          <th scope="col" className={TH}>
            Country
          </th>
          <th scope="col" className={TH}>
            Why they fit
          </th>
          <th scope="col" className={TH}>
            Key papers
          </th>
          <th scope="col" className={TH}>
            {withEmail ? 'Contact' : 'Links'}
          </th>
          {withFeedback && (
            <th scope="col" className={TH}>
              Feedback
            </th>
          )}
          {onRemove && (
            <th scope="col" className={TH}>
              <span className="sr-only">Remove</span>
            </th>
          )}
        </tr>
      </thead>
      <tbody>
        {people.map((person) => {
          const selected = person.openalexId === selectedId;
          return (
            <tr
              key={person.openalexId}
              onClick={
                onSelect &&
                ((event) => {
                  const trigger = event.currentTarget.querySelector<HTMLElement>('[data-row-open]');
                  onSelect(person, trigger ?? event.currentTarget);
                })
              }
              className={cn(
                !readOnly && 'cursor-pointer transition-colors',
                !readOnly && (selected ? 'bg-primary-50/60' : 'hover:bg-gray-50')
              )}
            >
              <td className={cn(TD, 'text-right tabular-nums text-gray-500')}>{person.rank}</td>
              <td className={cn(TD, 'break-words')}>
                <PersonName person={person} selected={selected} onSelect={onSelect} />
              </td>
              <td className={cn(TD, 'text-gray-700')}>
                <span className="line-clamp-2 break-words" title={person.institution || undefined}>
                  {person.institution || '–'}
                </span>
              </td>
              <td className={cn(TD, 'break-words text-gray-700')}>
                {person.country ? (
                  <span title={person.country}>{countryName(person.country)}</span>
                ) : (
                  '–'
                )}
              </td>
              <td className={cn(TD, 'text-gray-700')}>
                {/* Reasons are one line of at most 300 characters: shown whole
                    but for the rare one that runs past six lines here. */}
                {person.reasonPending ? (
                  <ReasonPlaceholder />
                ) : (
                  <span className="line-clamp-6 break-words" title={person.reason || undefined}>
                    {person.reason || '–'}
                  </span>
                )}
              </td>
              <td className={TD}>
                {person.keyPapers.length === 0 ? (
                  <span className="text-gray-400">–</span>
                ) : (
                  <ul className="space-y-1.5">
                    {person.keyPapers.map((paper, index) => (
                      <li
                        key={`${paper.url}-${index}`}
                        className="line-clamp-2 break-words text-[13px] leading-snug"
                      >
                        <PaperTitle title={paper.title} url={paper.url} />
                        {paper.year != null && (
                          <span className="ml-1 text-xs text-gray-500">({paper.year})</span>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </td>
              <td className={TD}>
                {withEmail ? (
                  <div className="flex flex-col gap-1 text-[13px]">
                    <EmailCell person={person} />
                    <div className="flex flex-wrap gap-x-3 gap-y-0.5">
                      <ProfileLinks person={person} readOnly={readOnly} />
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col gap-0.5">
                    <ProfileLinks person={person} readOnly={readOnly} />
                  </div>
                )}
              </td>
              {onSaveFeedback && (
                <td className={cn(TD, 'py-1.5')}>
                  <PersonVerdict person={person} onSave={onSaveFeedback} />
                </td>
              )}
              {onRemove && (
                <td className={cn(TD, 'px-1.5')}>
                  <RemoveButton person={person} onRemove={onRemove} />
                </td>
              )}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

/**
 * A phone's list: one stacked row per person, with everything the table's
 * columns hold that fits a narrow screen. A tap on the row opens the panel: the
 * name's button covers the row, so there is no click handler on the row itself.
 */
function CandidateRows({
  people,
  selectedId = null,
  onSelect,
  onRemove,
  onSaveFeedback,
}: CandidateTableProps) {
  const readOnly = onSelect == null;
  return (
    <ul className="tablet:hidden">
      {people.map((person) => {
        const selected = person.openalexId === selectedId;
        const place = [person.institution, countryName(person.country)].filter(Boolean).join(' · ');
        const firstPaper = person.keyPapers[0];
        const more = morePapers(person);
        return (
          <li
            key={person.openalexId}
            className={cn(
              'relative flex gap-3 border-b border-gray-100 px-4 py-3 text-sm',
              !readOnly && 'cursor-pointer transition-colors',
              !readOnly && (selected ? 'bg-primary-50/60' : 'active:bg-gray-50')
            )}
          >
            <span className="w-6 shrink-0 pt-px text-right tabular-nums text-gray-500">
              {person.rank}
            </span>
            <div className="min-w-0 flex-1">
              <PersonName person={person} selected={selected} onSelect={onSelect} stretch />
              {place && <p className="mt-0.5 break-words text-xs text-gray-600">{place}</p>}
              {person.reasonPending && <ReasonPlaceholder className="mt-2" />}
              {person.reason && (
                <p className="mt-1.5 line-clamp-5 break-words text-gray-700">{person.reason}</p>
              )}
              {firstPaper && (
                <p className="mt-1.5 line-clamp-2 break-words text-[13px] leading-snug">
                  <PaperTitle title={firstPaper.title} url={firstPaper.url} />
                  {firstPaper.year != null && (
                    <span className="ml-1 text-xs text-gray-500">({firstPaper.year})</span>
                  )}
                  {more > 0 && <span className="ml-1.5 text-xs text-gray-500">+{more} more</span>}
                </p>
              )}
              <div className="mt-1.5 flex items-center gap-4 text-[13px]">
                <ProfileLinks person={person} readOnly={readOnly} />
                {(onSaveFeedback || onRemove) && (
                  <span className="ml-auto flex items-center gap-2">
                    {onSaveFeedback && <PersonVerdict person={person} onSave={onSaveFeedback} />}
                    {onRemove && <RemoveButton person={person} onRemove={onRemove} />}
                  </span>
                )}
              </div>
              {person.emailStatus === 'found' && person.email && (
                <p className="mt-1 break-all text-[13px]">
                  <EmailAddress email={person.email} />
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/** The person's name: the button that opens their panel, or plain text when read-only. */
function PersonName({
  person,
  selected,
  onSelect,
  stretch = false,
}: {
  readonly person: RecruitingPerson;
  readonly selected: boolean;
  readonly onSelect: CandidateTableProps['onSelect'];
  /**
   * Spread the button's hit area over its row (the nearest positioned
   * ancestor), so a tap anywhere on a phone row opens the panel. The links and
   * buttons in the row are positioned too, so they stay on top of it.
   */
  readonly stretch?: boolean;
}) {
  if (onSelect == null) return <span className="font-medium text-gray-900">{person.name}</span>;
  return (
    <button
      type="button"
      data-row-open
      onClick={(event) => {
        event.stopPropagation();
        onSelect(person, event.currentTarget);
      }}
      aria-haspopup="dialog"
      aria-expanded={selected}
      className={cn(
        'rounded text-left font-medium text-gray-900 hover:text-primary-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500',
        stretch && "after:absolute after:inset-0 after:content-['']"
      )}
    >
      {person.name}
    </button>
  );
}

function ProfileLinks({
  person,
  readOnly,
}: {
  readonly person: RecruitingPerson;
  readonly readOnly: boolean;
}) {
  const linkedinUrl = safeWebUrl(person.linkedinUrl);
  if (readOnly) {
    // What the tool links to, as labels: a read-only list's people have no profiles to open.
    return (
      <>
        <span className="text-gray-500">OpenAlex</span>
        {person.orcid && <span className="text-gray-500">ORCID</span>}
        {person.linkedinUrl && <span className="text-gray-500">LinkedIn</span>}
      </>
    );
  }
  return (
    <>
      <ExternalLink href={person.openalexUrl} label={`${person.name} on OpenAlex`}>
        OpenAlex
      </ExternalLink>
      {person.orcidUrl && (
        <ExternalLink href={person.orcidUrl} label={`${person.name} on ORCID`}>
          ORCID
        </ExternalLink>
      )}
      {linkedinUrl && (
        <ExternalLink href={linkedinUrl} label={`${person.name} on LinkedIn`}>
          LinkedIn
        </ExternalLink>
      )}
    </>
  );
}

function RemoveButton({
  person,
  onRemove,
}: {
  readonly person: RecruitingPerson;
  readonly onRemove: (person: RecruitingPerson) => void;
}) {
  return (
    <button
      type="button"
      aria-label={`Remove ${person.name} from the list`}
      title="Remove from list"
      onClick={(event) => {
        event.stopPropagation();
        onRemove(person);
      }}
      className="relative flex h-8 w-8 items-center justify-center rounded-md text-gray-400 transition-colors hover:bg-red-50 hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 tablet:h-7 tablet:w-7"
    >
      <X className="h-4 w-4" aria-hidden="true" />
    </button>
  );
}

/** A listed person's email in its column: the address, "Looking…", or a dash. */
function EmailCell({ person }: { readonly person: RecruitingPerson }) {
  if (person.emailStatus === 'found' && person.email) {
    return (
      <span className="line-clamp-2 break-all" title={person.email}>
        <EmailAddress email={person.email} />
      </span>
    );
  }
  if (person.emailStatus === 'searching') return <span className="text-gray-500">Looking…</span>;
  return (
    <span className="text-gray-400">
      <span aria-hidden="true">–</span>
      <span className="sr-only">No email</span>
    </span>
  );
}

function EmailAddress({ email }: { readonly email: string }) {
  if (!isEmailAddress(email)) return <span className="text-gray-700">{email}</span>;
  return (
    <a
      href={`mailto:${email}`}
      onClick={stop}
      className="relative rounded text-primary-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
    >
      {email}
    </a>
  );
}

function PaperTitle({ title, url }: { readonly title: string; readonly url: string }) {
  const text = title || 'Untitled paper';
  if (!url) return <span className="text-gray-700">{text}</span>;
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      onClick={stop}
      title={text}
      className="relative rounded text-primary-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
    >
      {text}
    </a>
  );
}

function ExternalLink({
  href,
  label,
  children,
}: {
  readonly href: string;
  readonly label: string;
  readonly children: ReactNode;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={stop}
      aria-label={label}
      className="relative w-fit rounded text-primary-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
    >
      {children}
    </a>
  );
}

/** The table's bones while the list loads (a phone's stacked rows below the tablet width). */
export function CandidateTableSkeleton({ rows = 8 }: { readonly rows?: number }) {
  return (
    <div className="divide-y divide-gray-100" aria-hidden="true">
      <div className="hidden h-9 border-b border-gray-200 bg-gray-50 tablet:block" />
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="flex items-start gap-4 px-4 py-3 tablet:px-3">
          <Skeleton className="h-4 w-6 shrink-0" />
          <div className="min-w-0 flex-1 space-y-1.5 tablet:hidden">
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-3 w-2/3" />
            <Skeleton className="h-3.5 w-full" />
            <Skeleton className="h-3.5 w-4/5" />
          </div>
          <Skeleton className="hidden h-4 w-28 tablet:block" />
          <Skeleton className="hidden h-4 w-32 tablet:block" />
          <Skeleton className="hidden h-4 w-16 tablet:block" />
          <div className="hidden flex-1 space-y-1.5 tablet:block">
            <Skeleton className="h-3.5 w-full" />
            <Skeleton className="h-3.5 w-4/5" />
          </div>
          <div className="hidden w-[160px] space-y-1.5 tablet:block">
            <Skeleton className="h-3.5 w-full" />
            <Skeleton className="h-3.5 w-2/3" />
          </div>
        </div>
      ))}
    </div>
  );
}
