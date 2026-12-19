'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useUser } from '@/contexts/UserContext';
import { Button } from '@/components/ui/Button';
import { AuthorDetails, MAX_RECORDS } from '@/components/modals/OpenAlexPickerModal';
import { useSharedResearcherProfile } from '@/contexts/ResearcherProfileContext';
import { isActiveExecutionStatus, type ChatExecution } from '@/types/agentChat';
import {
  transformOpenAlexAuthor,
  type OpenAlexAuthor,
  type OpenAlexOutcomes,
  type OpenAlexIntent,
} from '@/types/researcherProfile';
import { cn } from '@/utils/styles';

interface OpenAlexSuggestionCardProps {
  /** Records the assistant proposed; nothing changes until the user saves. */
  readonly records: OpenAlexAuthor[];
  /** Whether the assistant proposed linking these records or removing them. */
  readonly intent: OpenAlexIntent;
  readonly execution: ChatExecution;
}

/**
 * OpenAlex records the assistant proposed linking to or removing from the
 * account, under the turn that proposed them. Each checkbox means "on my
 * account": a link card starts with every record ticked and a removal card
 * with every record unticked, and the user can untick a linked record either
 * way. Only the user's click changes the account, never a reply in chat.
 */
export function OpenAlexSuggestionCard({
  execution,
  records,
  intent,
}: OpenAlexSuggestionCardProps) {
  const profile = useSharedResearcherProfile();
  const linkedIds = (profile.authors ?? []).map((author) => author.id);
  // The user's ticks, over the default the assistant proposed.
  const [ticks, setTicks] = useState<Record<string, boolean>>({});
  const outcomes =
    execution.openalex_decisions?.[intent] ?? profile.confirmed[`${execution.id}:${intent}`];
  if (outcomes) return <ConfirmedRecords records={records} outcomes={outcomes} />;

  const active = isActiveExecutionStatus(execution.status);
  // Older cards have no saved decision. If part of the proposal is already
  // applied, start from the current links instead of proposing the rest again.
  const alreadyApplied =
    !!profile.authors &&
    records.some((author) => linkedIds.includes(author.id) === (intent === 'link'));
  const wanted = (id: string) =>
    ticks[id] ?? (alreadyApplied ? linkedIds.includes(id) : intent === 'link');
  const toAdd = records.filter((a) => wanted(a.id) && !linkedIds.includes(a.id)).map((a) => a.id);
  const toRemove = records
    .filter((a) => !wanted(a.id) && linkedIds.includes(a.id))
    .map((a) => a.id);
  const tooMany = linkedIds.length - toRemove.length + toAdd.length > MAX_RECORDS;
  const loading = profile.authors === undefined && !profile.failed;

  function save() {
    return profile.confirmCard({
      executionId: execution.id,
      intent,
      choices: Object.fromEntries(records.map((author) => [author.id, wanted(author.id)])),
    });
  }

  const action = profile.saving ? 'Saving…' : actionLabel(toAdd.length, toRemove.length, intent);
  const title = alreadyApplied
    ? 'Review your OpenAlex records'
    : cardTitle(intent, records.length > 1);

  return (
    <section
      aria-label={title}
      className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm"
    >
      <h3 className="text-sm font-semibold text-gray-900">{title}</h3>
      <p className="mt-1 text-xs text-gray-500">
        {alreadyApplied ? CHANGED_SINCE : INTROS[intent]} Only checked records from this list will
        be linked when you save.
      </p>
      <ul className="mt-3 space-y-2">
        {records.map((author) => (
          <RecordRow
            key={author.id}
            author={author}
            linked={linkedIds.includes(author.id)}
            wanted={wanted(author.id)}
            disabled={active || loading || profile.failed || profile.saving}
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
          An account can link up to {MAX_RECORDS} records. Untick some, or remove one under Edit
          Profile → Social Presence.
        </p>
      )}
      {!active && (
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

const OUTCOME_LABELS = {
  kept: 'Kept',
  linked: 'Linked',
  removed: 'Removed',
  skipped: 'Skipped',
} as const;

function ConfirmedRecords({
  records,
  outcomes,
}: {
  readonly records: OpenAlexAuthor[];
  readonly outcomes: OpenAlexOutcomes;
}) {
  const { user } = useUser();
  const authorId = user?.authorProfile?.id;
  return (
    <section
      aria-label="Saved OpenAlex choices"
      className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm"
    >
      <h3 className="text-sm font-semibold text-gray-900">OpenAlex choices saved</h3>
      <ul className="mt-2 divide-y divide-gray-100">
        {records.map((author) => (
          <li key={author.id} className="flex items-center justify-between gap-3 py-2">
            <div className="min-w-0">
              <div className="break-words text-sm font-medium text-gray-900">{author.name}</div>
              <div className="break-words text-xs text-gray-500">
                {[author.id, author.institutions[0]].filter(Boolean).join(' · ')}
              </div>
            </div>
            <span className="shrink-0 text-xs font-medium text-gray-700">
              {OUTCOME_LABELS[outcomes[author.id]]}
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-gray-500">
        These were your choices for this message.{' '}
        {authorId ? (
          <>
            Manage your records on{' '}
            <Link className="text-primary-600 hover:underline" href={`/author/${authorId}`}>
              your author page
            </Link>{' '}
            under Edit Profile → Social Presence.
          </>
        ) : (
          'Manage your records from the researcher profile button in chat.'
        )}
      </p>
    </section>
  );
}

const INTROS = {
  link: 'The assistant found these records. Check the ones that belong to you.',
  remove: 'The assistant suggested removing these records. Check any you want to keep.',
} as const;

const CHANGED_SINCE =
  'Your linked records have changed since this suggestion. Review the current selection before saving.';

const TITLES = {
  link: ['Is this your OpenAlex record?', 'Are these your OpenAlex records?'],
  remove: ['Remove this OpenAlex record?', 'Remove these OpenAlex records?'],
} as const;

function cardTitle(intent: 'link' | 'remove', several: boolean) {
  return TITLES[intent][several ? 1 : 0];
}

function actionLabel(adding: number, removing: number, intent: OpenAlexIntent) {
  if (!adding && !removing)
    return intent === 'remove' ? 'Keep current records' : 'Keep current selection';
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
