'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { AuthorDetails, MAX_RECORDS } from '@/components/modals/ResearcherProfileModal';
import { useSharedResearcherProfile } from '@/contexts/ResearcherProfileContext';
import type { ChatExecution } from '@/types/agentChat';
import { transformOpenAlexAuthor, type OpenAlexAuthor } from '@/types/researcherProfile';
import { cn } from '@/utils/styles';

interface OpenAlexSuggestionCardProps {
  /** Records the assistant proposed; nothing changes until the user saves. */
  readonly records: OpenAlexAuthor[];
  /** Whether the assistant proposed linking these records or removing them. */
  readonly intent: 'link' | 'remove';
}

/**
 * OpenAlex records the assistant proposed linking to or removing from the
 * account, under the turn that proposed them. Each checkbox means "on my
 * account": a link card starts with every record ticked and a removal card
 * with every record unticked, and the user can untick a linked record either
 * way. Only the user's click changes the account, never a reply in chat.
 */
export function OpenAlexSuggestionCard({ records, intent }: OpenAlexSuggestionCardProps) {
  const profile = useSharedResearcherProfile();
  const linkedIds = (profile.authors ?? []).map((author) => author.id);
  // The user's ticks, over the default the assistant proposed.
  const [ticks, setTicks] = useState<Record<string, boolean>>({});
  const wanted = (id: string) => ticks[id] ?? intent === 'link';
  const toAdd = records.filter((a) => wanted(a.id) && !linkedIds.includes(a.id)).map((a) => a.id);
  const toRemove = records
    .filter((a) => !wanted(a.id) && linkedIds.includes(a.id))
    .map((a) => a.id);
  const tooMany = linkedIds.length - toRemove.length + toAdd.length > MAX_RECORDS;
  const loading = profile.authors === undefined && !profile.failed;

  function save() {
    // Adding alone appends on the server; a removal replaces the reviewed list.
    if (!toRemove.length) return profile.append(toAdd);
    return profile.save([...linkedIds.filter((id) => !toRemove.includes(id)), ...toAdd]);
  }

  const action = profile.saving ? 'Saving…' : actionLabel(toAdd.length, toRemove.length);
  const title = cardTitle(intent, records.length > 1);

  return (
    <section
      aria-label={title}
      className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm"
    >
      <h3 className="text-sm font-semibold text-gray-900">{title}</h3>
      <p className="mt-1 text-xs text-gray-500">
        {intent === 'link'
          ? 'The assistant found these. Nothing is saved until you link them.'
          : 'The assistant suggested removing these. Nothing changes until you remove them.'}{' '}
        Ticked records stay on your account; you can change them later in Settings.
      </p>
      <ul className="mt-3 space-y-2">
        {records.map((author) => (
          <RecordRow
            key={author.id}
            author={author}
            linked={linkedIds.includes(author.id)}
            wanted={wanted(author.id)}
            disabled={loading || profile.saving}
            onToggle={() => setTicks((all) => ({ ...all, [author.id]: !wanted(author.id) }))}
          />
        ))}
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
      {(toAdd.length > 0 || toRemove.length > 0) && (
        <div className="mt-3 flex justify-end">
          <Button
            variant={toRemove.length && !toAdd.length ? 'destructive' : 'default'}
            disabled={loading || profile.failed || profile.saving || tooMany}
            onClick={save}
          >
            {action}
          </Button>
        </div>
      )}
    </section>
  );
}

const TITLES = {
  link: ['Is this your OpenAlex record?', 'Are these your OpenAlex records?'],
  remove: ['Remove this OpenAlex record?', 'Remove these OpenAlex records?'],
} as const;

function cardTitle(intent: 'link' | 'remove', several: boolean) {
  return TITLES[intent][several ? 1 : 0];
}

function actionLabel(adding: number, removing: number) {
  if (adding && removing) return 'Save changes';
  if (removing) return removing > 1 ? `Remove ${removing} records` : 'Remove from my account';
  return adding > 1 ? `Link ${adding} records` : 'Link to my account';
}

function RecordRow({
  author,
  linked,
  wanted,
  disabled,
  onToggle,
}: {
  readonly author: OpenAlexAuthor;
  readonly linked: boolean;
  readonly wanted: boolean;
  readonly disabled: boolean;
  readonly onToggle: () => void;
}) {
  let status: { text: string; className: string } | null = null;
  if (linked && wanted) status = { text: 'Linked to your account', className: 'text-gray-700' };
  else if (linked) status = { text: 'Will be removed', className: 'text-red-600' };
  else if (!wanted) status = { text: 'Not on your account', className: 'text-gray-500' };

  return (
    <li>
      <label
        className={cn(
          'flex cursor-pointer items-start gap-3 rounded-lg border p-3',
          wanted ? 'border-primary-500 bg-primary-50' : 'border-gray-200'
        )}
      >
        <input
          type="checkbox"
          disabled={disabled}
          checked={wanted}
          onChange={onToggle}
          className="mt-1 shrink-0 accent-primary-500"
        />
        <span className="min-w-0">
          {status && (
            <span className={cn('mb-1 block text-xs font-semibold', status.className)}>
              {status.text}
            </span>
          )}
          <AuthorDetails author={author} />
        </span>
      </label>
    </li>
  );
}

/** A turn's proposed records, each once: those to link and those to remove. */
export function proposedRecords(execution: ChatExecution) {
  const link = new Map<string, OpenAlexAuthor>();
  const remove = new Map<string, OpenAlexAuthor>();
  for (const item of execution.activity ?? []) {
    if (item.type !== 'tool_call' || item.status !== 'succeeded') continue;
    for (const raw of item.openalex_records ?? []) {
      const author = transformOpenAlexAuthor(raw);
      if (!link.has(author.id)) link.set(author.id, author);
    }
    for (const raw of item.openalex_removals ?? []) {
      const author = transformOpenAlexAuthor(raw);
      if (!remove.has(author.id)) remove.set(author.id, author);
    }
  }
  return { link: Array.from(link.values()), remove: Array.from(remove.values()) };
}
