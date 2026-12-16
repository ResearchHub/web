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

interface Props {
  profile: ReturnType<typeof useResearcherProfile>;
  onClose: () => void;
  onEditLinks?: () => void;
}

export function ResearcherProfileModal({ profile, onClose, onEditLinks }: Props) {
  const { user } = useUser();
  const account = user?.authorProfile;
  const { author, saving } = profile;
  const [searching, setSearching] = useState(false);
  const [selected, setSelected] = useState<string>();

  async function save(id: string | null) {
    if (await profile.save(id)) onClose();
  }

  return (
    <BaseModal
      isOpen
      onClose={() => {
        if (!saving) onClose();
      }}
      maxWidth="max-w-lg"
      title={searching ? 'Find your OpenAlex profile' : 'Researcher profile'}
      footer={
        searching && (
          <div className="flex justify-between gap-3">
            <Button
              variant="ghost"
              disabled={saving}
              onClick={() => {
                setSearching(false);
                setSelected(undefined);
              }}
            >
              Back
            </Button>
            <Button
              disabled={!selected || saving || selected === author?.id}
              onClick={() => selected && save(selected)}
            >
              {saving ? 'Saving…' : 'Use this profile'}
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
          selected={selected}
          onSelect={setSelected}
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
                {author && <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden />}{' '}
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
                  disabled={author === undefined || saving}
                  onClick={() => setSearching(true)}
                >
                  {author === undefined ? 'Loading…' : author ? 'Change' : 'Find profile'}
                </Button>
              )}
            </div>
            {profile.failed && (
              <p role="alert" className="text-sm text-red-600">
                Couldn’t load your selection.
              </p>
            )}
            {author && (
              <div className="mt-3">
                <AuthorDetails author={author} />
                <Button
                  variant="link"
                  className="mt-2 text-xs text-red-600"
                  disabled={saving}
                  onClick={() => save(null)}
                >
                  {saving ? 'Disconnecting…' : 'Disconnect OpenAlex'}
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
  selected?: string;
  onSelect: (id?: string) => void;
  saving: boolean;
}

function OpenAlexPicker({
  name,
  university,
  orcidConnected,
  ...choice
}: ChoiceProps & { name: string; university?: string; orcidConnected?: boolean }) {
  const [query, setQuery] = useState(name);
  const filter = useInstitutionFilter(university ?? '');
  const orcid = useOrcidSuggestion(Boolean(orcidConnected));
  const term = query.trim();
  const direct = /^(?:https?:\/\/(?:www\.)?openalex\.org\/)?A\d+\/?$/i.test(term);
  const suggestion = !direct && !filter.edited && query === name ? orcid?.data : null;
  const institutionId = direct ? undefined : filter.selected?.id;
  const resolving = !direct && !filter.edited && filter.query.trim().length >= 2 && !filter.lookup;

  return (
    <div className="space-y-3 text-sm text-gray-600">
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
            choice.onSelect(undefined);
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
                choice.onSelect(undefined);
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
                  choice.onSelect(undefined);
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
                          choice.onSelect(undefined);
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
      <p className="text-xs">Search by name or paste an OpenAlex author ID or URL.</p>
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
        .filter((match) => match.id !== suggestedId)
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
  selected,
  onSelect,
  saving,
}: ChoiceProps & { match: OpenAlexAuthor; suggested?: boolean }) {
  const { ref, reply } = useRecentPublications(match.id);
  return (
    <div
      ref={ref}
      className={cn(
        'rounded-xl border',
        selected === match.id ? 'border-primary-500 bg-primary-50' : 'border-gray-200'
      )}
    >
      <label className="flex cursor-pointer items-start gap-3 px-3 pt-3">
        <input
          type="radio"
          name="openalex-author"
          disabled={saving}
          checked={selected === match.id}
          onChange={() => onSelect(match.id)}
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

function AuthorDetails({ author }: { author: OpenAlexAuthor }) {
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
