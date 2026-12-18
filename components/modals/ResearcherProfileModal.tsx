'use client';

import { useState } from 'react';
import { useUser } from '@/contexts/UserContext';
import { CheckCircle2, ExternalLink, Landmark, Search, X } from 'lucide-react';
import { BaseModal } from '@/components/ui/BaseModal';
import { Button } from '@/components/ui/Button';
import {
  useOpenAlexSearch,
  useRecentPublications,
  useOrcidSuggestion,
  useInstitutionFilter,
  type useResearcherProfile,
} from '@/hooks/useResearcherProfile';
import type { OpenAlexAuthor } from '@/types/researcherProfile';
import { cn } from '@/utils/styles';

// Matches the backend's limit on records per account.
export const MAX_RECORDS = 10;

interface Props {
  profile: ReturnType<typeof useResearcherProfile>;
  onClose: () => void;
  onEditLinks?: () => void;
}

export function ResearcherProfileModal({ profile, onClose, onEditLinks }: Props) {
  const { user } = useUser();
  const account = user?.authorProfile;
  const { authors, saving } = profile;
  const linked = authors ?? [];
  const linkedIds = linked.map((author) => author.id);
  // A new server snapshot (including after a conflict) invalidates the draft.
  const [editing, setEditing] = useState<OpenAlexAuthor[]>();
  const searching = editing !== undefined && editing === authors;
  const [chosen, setChosen] = useState<OpenAlexAuthor[]>([]);
  const chosenIds = chosen.map((author) => author.id);
  const full = chosen.length >= MAX_RECORDS;
  const changed =
    chosen.length !== linkedIds.length || chosenIds.some((id, index) => id !== linkedIds[index]);

  async function save(ids: string[], close = true) {
    if ((await profile.save(ids)) && close) onClose();
  }

  function toggle(author: OpenAlexAuthor) {
    setChosen((records) => {
      if (records.some((record) => record.id === author.id)) {
        return records.filter((record) => record.id !== author.id);
      }
      if (records.length >= MAX_RECORDS) return records;
      if (!linkedIds.includes(author.id)) return [...records, author];
      // Undo must restore the original primary and order, even after new picks.
      const keep = new Set([...records.map((record) => record.id), author.id]);
      return [
        ...linked.filter((item) => keep.has(item.id)),
        ...records.filter((item) => !linkedIds.includes(item.id)),
      ];
    });
  }

  let action = 'Save changes';
  if (saving) action = 'Saving…';
  else if (!linked.length)
    action = chosen.length > 1 ? `Use ${chosen.length} records` : 'Use this profile';
  else if (!chosen.length) action = 'Remove all records';

  return (
    <BaseModal
      isOpen
      onClose={() => {
        if (!saving) onClose();
      }}
      maxWidth="max-w-lg"
      title={
        searching
          ? linked.length
            ? 'Edit your OpenAlex records'
            : 'Find your OpenAlex profile'
          : 'Researcher profile'
      }
      footer={
        searching && (
          <div className="flex justify-between gap-3">
            <Button variant="ghost" disabled={saving} onClick={() => setEditing(undefined)}>
              Back
            </Button>
            <Button
              disabled={!changed || saving}
              variant={linked.length && !chosen.length ? 'destructive' : 'default'}
              onClick={() => save(chosenIds)}
            >
              {action}
            </Button>
          </div>
        )
      }
    >
      {searching ? (
        <OpenAlexPicker
          name={[account?.firstName || user?.firstName, account?.lastName || user?.lastName]
            .filter(Boolean)
            .join(' ')}
          university={account?.universityName}
          orcidConnected={account?.isOrcidConnected}
          linkedAuthors={linked}
          chosen={chosen}
          linked={linkedIds}
          full={full}
          onToggle={toggle}
          saving={saving}
        />
      ) : (
        <>
          <p className="mb-4 text-sm text-gray-600">
            Save your OpenAlex profile to your ResearchHub account. The assistant uses your papers
            to summarize your research interests and methods. Your selection stays private and
            doesn’t claim publications on your public profile.
          </p>
          <div className="rounded-xl border border-gray-200 p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 font-medium">
                {linked.length > 0 && (
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden />
                )}{' '}
                OpenAlex
              </span>
              {profile.failed ? (
                <Button variant="outlined" size="sm" onClick={profile.retry}>
                  Retry
                </Button>
              ) : (
                <Button
                  variant="outlined"
                  size="sm"
                  disabled={authors === undefined || saving}
                  onClick={() => {
                    setChosen(linked);
                    setEditing(authors);
                  }}
                >
                  {authors === undefined
                    ? 'Loading…'
                    : linked.length
                      ? 'Add or remove'
                      : 'Find profile'}
                </Button>
              )}
            </div>
            {profile.failed && (
              <p role="alert" className="text-sm text-red-600">
                Couldn’t load your selection.
              </p>
            )}
            {linked.length > 0 && (
              <div className="mt-3 space-y-3">
                {linked.map((author, index) => (
                  <div key={author.id} className={cn(index > 0 && 'border-t border-gray-100 pt-3')}>
                    <AuthorDetails author={author} />
                    {linked.length > 1 && (
                      <Button
                        variant="link"
                        className="mt-1 text-xs text-gray-600"
                        disabled={saving}
                        onClick={() =>
                          save(
                            linkedIds.filter((id) => id !== author.id),
                            false
                          )
                        }
                      >
                        Remove this record
                      </Button>
                    )}
                  </div>
                ))}
                <p className="text-xs text-gray-500">
                  OpenAlex sometimes splits one person’s papers across several records. Add each
                  record that lists your papers.
                </p>
                <Button
                  variant="link"
                  className="text-xs text-red-600"
                  disabled={saving}
                  onClick={() => save([])}
                >
                  {saving ? 'Saving…' : 'Disconnect OpenAlex'}
                </Button>
              </div>
            )}
          </div>
          {onEditLinks && (
            <Button variant="ghost" className="mt-3 w-full" disabled={saving} onClick={onEditLinks}>
              Manage ORCID and Google Scholar
            </Button>
          )}
        </>
      )}
    </BaseModal>
  );
}

interface ChoiceProps {
  /** The selection being edited, kept across searches. */
  chosen: OpenAlexAuthor[];
  /** Records on the account when the picker opened. */
  linked: string[];
  /** No more records fit on the account. */
  full: boolean;
  onToggle: (author: OpenAlexAuthor) => void;
  saving: boolean;
}

function SelectedRecords({
  chosen,
  linkedAuthors,
  full,
  onToggle,
  saving,
}: ChoiceProps & { linkedAuthors: OpenAlexAuthor[] }) {
  const removed = linkedAuthors.filter((author) => !chosen.some((item) => item.id === author.id));
  if (!chosen.length && !removed.length) return null;
  return (
    <section
      aria-label="Selected records"
      className="sticky top-0 z-10 rounded-lg border border-gray-200 bg-white px-3 py-2 shadow-sm"
    >
      <h3 aria-live="polite" className="mb-1 text-xs font-semibold text-gray-900">
        Selected records ({chosen.length} of {MAX_RECORDS})
      </h3>
      <ul className="max-h-[22dvh] overflow-y-auto">
        {[...chosen, ...removed].map((author) => {
          const removing = removed.includes(author);
          const action = removing ? 'Undo removal' : 'Remove';
          return (
            <li key={author.id} className="flex items-center gap-2 py-1 text-xs">
              <div className="min-w-0 flex-1">
                <div
                  className={cn('truncate font-medium text-gray-900', removing && 'line-through')}
                >
                  {author.name}
                </div>
                <div className="truncate">
                  {author.id}
                  {author.institutions[0] && ' · ' + author.institutions[0]}
                </div>
              </div>
              <button
                type="button"
                disabled={saving || (removing && full)}
                className="flex shrink-0 items-center gap-1 rounded px-2 py-1.5 hover:bg-gray-100 disabled:opacity-50"
                aria-label={action + ' ' + author.name + ' ' + author.id}
                onClick={() => onToggle(author)}
              >
                {removing ? 'Undo' : <X className="h-4 w-4" aria-hidden />}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function OpenAlexPicker({
  name,
  university,
  orcidConnected,
  linkedAuthors,
  ...choice
}: ChoiceProps & {
  name: string;
  university?: string;
  orcidConnected?: boolean;
  /** Keep removals available to undo while the picker is open. */
  linkedAuthors: OpenAlexAuthor[];
}) {
  const [query, setQuery] = useState(name);
  const filter = useInstitutionFilter(university ?? '');
  const orcid = useOrcidSuggestion(Boolean(orcidConnected));
  const term = query.trim();
  const direct = /^(?:https?:\/\/(?:www\.)?openalex\.org\/)?A\d+\/?$/i.test(term);
  const suggestion =
    !direct && !filter.edited && query === name && !choice.linked.includes(orcid?.data?.id ?? '')
      ? orcid?.data
      : null;
  const institutionId = direct ? undefined : filter.selected?.id;
  const resolving = !direct && !filter.edited && filter.query.trim().length >= 2 && !filter.lookup;

  return (
    <div className="space-y-3 text-sm text-gray-600">
      <SelectedRecords {...choice} linkedAuthors={linkedAuthors} />
      <label className="relative block">
        <span className="sr-only">Name or OpenAlex author ID</span>
        <Search className="absolute left-3 top-3 h-4 w-4 text-gray-500" aria-hidden />
        <input
          type="search"
          value={query}
          maxLength={150}
          disabled={choice.saving}
          placeholder="Name or OpenAlex author ID"
          onChange={(event) => {
            setQuery(event.target.value);
          }}
          className="h-10 w-full rounded-lg border border-gray-300 pl-9 pr-3 text-base focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
        />
      </label>
      {!direct && (
        <div>
          <div className="relative">
            <Landmark className="absolute left-3 top-3 h-4 w-4 text-gray-500" aria-hidden />
            <input
              aria-label="Filter by institution"
              value={filter.query}
              maxLength={150}
              disabled={choice.saving}
              placeholder="Filter by institution"
              onChange={(event) => {
                filter.setQuery(event.target.value);
              }}
              className={cn(
                'h-10 w-full rounded-lg border pl-9 pr-10 text-base focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500',
                filter.selected
                  ? 'border-primary-300 bg-primary-50 text-primary-800'
                  : 'border-gray-300'
              )}
            />
            {filter.query && (
              <button
                type="button"
                aria-label="Clear institution"
                disabled={choice.saving}
                className="absolute right-0 top-0 flex h-10 w-10 items-center justify-center rounded-lg hover:bg-gray-100"
                onClick={() => {
                  filter.setQuery('');
                }}
              >
                <X className="h-4 w-4" aria-hidden />
              </button>
            )}
          </div>
          {!filter.selected && filter.query.trim().length >= 2 && (
            <div className="mt-1 text-xs" aria-live="polite">
              {!filter.lookup ? (
                'Looking up institutions…'
              ) : filter.lookup.failed ? (
                'Institution lookup unavailable. Showing all institutions.'
              ) : !filter.lookup.data?.length ? (
                'No matching institution. Showing all institutions.'
              ) : (
                <>
                  <p className="mb-1">Choose an institution to filter results</p>
                  <div className="max-h-36 overflow-y-auto rounded-lg border border-gray-200">
                    {filter.lookup.data.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        disabled={choice.saving}
                        className="block w-full px-3 py-2 text-left text-sm hover:bg-primary-50 focus:bg-primary-50"
                        onClick={() => {
                          filter.choose(item);
                        }}
                      >
                        {item.name}
                        {item.country && ' · ' + item.country}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      )}
      <p className="text-xs">
        Search by name or paste an OpenAlex author ID or URL. OpenAlex sometimes splits one person’s
        papers across several records: select each one that lists your papers.
      </p>
      {orcid?.failed && !direct && (
        <p className="text-xs">
          Couldn’t check your connected ORCID. You can still search by name.
        </p>
      )}
      {suggestion && <AuthorOption {...choice} match={suggestion} suggested />}
      {term.length < 2 ? (
        <p>Enter at least two characters.</p>
      ) : (
        !resolving && (
          <AuthorResults
            key={JSON.stringify([term, institutionId])}
            query={term}
            institutionId={institutionId}
            suggestedId={suggestion?.id}
            {...choice}
          />
        )
      )}
    </div>
  );
}

function AuthorResults({
  query,
  institutionId,
  suggestedId,
  ...choice
}: ChoiceProps & { query: string; institutionId?: string; suggestedId?: string }) {
  const search = useOpenAlexSearch(query, institutionId);
  return (
    <div className="space-y-3">
      {search.matches
        .filter((match) => match.id !== suggestedId && !choice.linked.includes(match.id))
        .map((match) => (
          <AuthorOption key={match.id} match={match} {...choice} />
        ))}
      {search.loading ? (
        <p role="status">Searching OpenAlex…</p>
      ) : search.failed ? (
        <p role="alert">
          Couldn’t search OpenAlex.{' '}
          <Button variant="link" onClick={search.retry}>
            Try again
          </Button>
        </p>
      ) : search.hasMore ? (
        <Button
          className="w-full"
          variant="outlined"
          disabled={choice.saving}
          onClick={search.more}
        >
          Show more results
        </Button>
      ) : (
        search.matches.length === 0 &&
        !suggestedId && (
          <p role="status">
            {institutionId
              ? 'No matches at this institution. Clear the filter to search all institutions.'
              : 'No matches. Try another spelling or paste your OpenAlex author ID.'}
          </p>
        )
      )}
    </div>
  );
}

function AuthorOption({
  match,
  suggested,
  chosen,
  full,
  onToggle,
  saving,
}: ChoiceProps & { match: OpenAlexAuthor; suggested?: boolean }) {
  const { ref, reply } = useRecentPublications(match.id);
  const checked = chosen.some((author) => author.id === match.id);
  return (
    <div
      ref={ref}
      className={cn(
        'rounded-xl border',
        checked ? 'border-primary-500 bg-primary-50' : 'border-gray-200'
      )}
    >
      <label className="flex cursor-pointer items-start gap-3 px-3 pt-3">
        <input
          type="checkbox"
          disabled={saving || (full && !checked)}
          checked={checked}
          onChange={() => onToggle(match)}
          className="mt-1 shrink-0 accent-primary-500"
        />
        <span className="min-w-0">
          {suggested && (
            <span className="mb-1 block text-xs font-semibold text-emerald-700">
              Suggested from your connected ORCID
            </span>
          )}
          <AuthorDetails author={match} />
          {reply?.data && reply.data.length > 0 && (
            <span className="mt-2 block text-xs">
              <span className="font-medium text-gray-800">Recent publications</span>
              {reply.data.map((title) => (
                <span key={title} title={title} className="mt-1 line-clamp-2 break-words">
                  • {title}
                </span>
              ))}
            </span>
          )}
        </span>
      </label>
      <a
        href={`https://openalex.org/${match.id}`}
        target="_blank"
        rel="noopener noreferrer"
        className="mb-3 ml-9 mt-2 inline-flex items-center gap-1 text-xs font-medium text-primary-600 hover:underline"
      >
        View publications <ExternalLink className="h-3 w-3" aria-hidden />
      </a>
    </div>
  );
}

export function AuthorDetails({ author }: { readonly author: OpenAlexAuthor }) {
  const metrics = [
    author.works != null && `${author.works.toLocaleString()} publications`,
    author.citations != null && `${author.citations.toLocaleString()} citations`,
  ]
    .filter(Boolean)
    .join(' · ');
  return (
    <span className="block min-w-0 space-y-0.5 break-words text-sm text-gray-600">
      <span className="block font-semibold text-gray-900">{author.name}</span>
      <span className="block">{author.institutions.slice(0, 2).join(' · ')}</span>
      <span className="block text-xs">{metrics}</span>
      <span className="block text-xs">{author.topics.slice(0, 3).join(' · ')}</span>
      <span className="block text-xs text-gray-500">
        {author.id}
        {author.orcid && ' · ORCID ' + author.orcid}
      </span>
    </span>
  );
}
