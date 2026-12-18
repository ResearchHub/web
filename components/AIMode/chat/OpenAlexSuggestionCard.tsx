'use client';

import { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { AuthorDetails, MAX_RECORDS } from '@/components/modals/ResearcherProfileModal';
import { useSharedResearcherProfile } from '@/contexts/ResearcherProfileContext';
import type { ChatExecution } from '@/types/agentChat';
import { transformOpenAlexAuthor, type OpenAlexAuthor } from '@/types/researcherProfile';
import { cn } from '@/utils/styles';

interface OpenAlexSuggestionCardProps {
  /** Records the assistant believes are the user's; none are saved yet. */
  readonly suggested: OpenAlexAuthor[];
}

/**
 * The assistant's suggested OpenAlex records, under the turn that found them.
 * The assistant can only suggest: records reach the account when the user
 * ticks them here and clicks, never from a reply in chat.
 */
export function OpenAlexSuggestionCard({ suggested }: OpenAlexSuggestionCardProps) {
  const profile = useSharedResearcherProfile();
  const linkedIds = (profile.authors ?? []).map((author) => author.id);
  const open = suggested.filter((author) => !linkedIds.includes(author.id));
  // Everything the assistant offered starts ticked; unticking is the user's call.
  const [unticked, setUnticked] = useState<string[]>([]);
  const picked = open.map((author) => author.id).filter((id) => !unticked.includes(id));
  const tooMany = linkedIds.length + picked.length > MAX_RECORDS;
  const loading = profile.authors === undefined && !profile.failed;

  function toggle(id: string) {
    setUnticked((ids) => (ids.includes(id) ? ids.filter((value) => value !== id) : [...ids, id]));
  }

  let action = 'Link to my account';
  if (profile.saving) action = 'Linking…';
  else if (picked.length > 1) action = `Link ${picked.length} records`;

  return (
    <section
      aria-label="Suggested OpenAlex records"
      className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm"
    >
      <h3 className="text-sm font-semibold text-gray-900">
        {suggested.length > 1
          ? 'Are these your OpenAlex records?'
          : 'Is this your OpenAlex record?'}
      </h3>
      <p className="mt-1 text-xs text-gray-500">
        The assistant found these. Nothing is saved until you link them, and you can change them
        later in Settings.
      </p>
      <ul className="mt-3 space-y-2">
        {suggested.map((author) => {
          const isLinked = linkedIds.includes(author.id);
          return (
            <li key={author.id}>
              <label
                className={cn(
                  'flex items-start gap-3 rounded-lg border p-3',
                  isLinked || picked.includes(author.id)
                    ? 'border-primary-500 bg-primary-50'
                    : 'border-gray-200',
                  isLinked ? 'cursor-default' : 'cursor-pointer'
                )}
              >
                {isLinked ? (
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
                    aria-label="Linked"
                  />
                ) : (
                  <input
                    type="checkbox"
                    disabled={profile.saving}
                    checked={picked.includes(author.id)}
                    onChange={() => toggle(author.id)}
                    className="mt-1 shrink-0 accent-primary-500"
                  />
                )}
                <span className="min-w-0">
                  {isLinked && (
                    <span className="mb-1 block text-xs font-semibold text-gray-700">
                      Linked to your account
                    </span>
                  )}
                  <AuthorDetails author={author} />
                </span>
              </label>
            </li>
          );
        })}
      </ul>
      {profile.failed && (
        <p role="alert" className="mt-3 text-sm text-red-600">
          Couldn’t load your linked records.{' '}
          <Button variant="link" className="text-sm" onClick={profile.retry}>
            Retry
          </Button>
        </p>
      )}
      {tooMany && (
        <p className="mt-3 text-sm text-red-600">
          An account can link up to {MAX_RECORDS} records. Untick some, or remove one in Settings.
        </p>
      )}
      {open.length > 0 && (
        <div className="mt-3 flex justify-end">
          <Button
            disabled={loading || profile.failed || profile.saving || !picked.length || tooMany}
            onClick={() => profile.append(picked)}
          >
            {action}
          </Button>
        </div>
      )}
    </section>
  );
}

/** Every record a turn's `suggest_openalex_records` calls offered, each once. */
export function suggestedRecords(execution: ChatExecution): OpenAlexAuthor[] {
  const records = new Map<string, OpenAlexAuthor>();
  for (const item of execution.activity ?? []) {
    if (item.type !== 'tool_call' || item.status !== 'succeeded') continue;
    for (const raw of item.openalex_records ?? []) {
      const author = transformOpenAlexAuthor(raw);
      if (!records.has(author.id)) records.set(author.id, author);
    }
  }
  return Array.from(records.values());
}
