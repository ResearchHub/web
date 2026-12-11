'use client';

import { useState } from 'react';
import { BadgeCheck, ChevronDown, ChevronUp, ExternalLink, Heart } from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import type {
  ProspectLead,
  ProspectLeadContext,
  ProspectLeadStatus,
  ProspectPerson,
} from '@/types/prospect';
import { formatTimestamp } from '@/utils/date';
import {
  FOUND_BY_LABEL,
  SIGNAL_LABEL,
  authorKindLabel,
  formatFollowers,
  isXUrl,
  xProfileUrl,
} from './prospectLabels';

const STATUS_LABEL: Record<Exclude<ProspectLeadStatus, 'new'>, string> = {
  contacted: 'Contacted',
  dismissed: 'Dismissed',
};

interface ProspectPersonCardProps {
  person: ProspectPerson;
  /** A status change is being saved: no second one until it is. */
  isSaving: boolean;
  onStatusChange: (person: ProspectPerson, status: ProspectLeadStatus) => void;
}

/** X's verification types that earn a check mark. */
function isVerified(verified: string): boolean {
  return Boolean(verified) && verified !== 'none';
}

function initial(name: string): string {
  return (name.trim()[0] ?? '?').toUpperCase();
}

/**
 * `text` split around the first run of `quote`'s words, ignoring case and
 * spacing, so the words that made the post a lead can be marked in it; null
 * when the post does not contain them.
 */
function splitOnQuote(text: string, quote: string): [string, string, string] | null {
  const words = quote.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return null;
  const escaped = words.map((word) => word.replaceAll(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`));
  const match = new RegExp(escaped.join(String.raw`\s+`), 'i').exec(text);
  if (!match) return null;
  const end = match.index + match[0].length;
  return [text.slice(0, match.index), match[0], text.slice(end)];
}

/** Name, check mark, handle and date, as a post's first line on X. */
function PostByline({
  name,
  username,
  verified = '',
  postedAt,
}: Readonly<{ name: string; username: string; verified?: string; postedAt?: string }>) {
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-x-1 text-sm leading-5">
      <span className="truncate font-semibold text-gray-900">
        {name || (username ? `@${username}` : 'Unknown author')}
      </span>
      {isVerified(verified) && (
        <BadgeCheck className="h-4 w-4 flex-shrink-0 text-primary-500" aria-label="Verified on X" />
      )}
      {name && username && <span className="truncate text-gray-500">@{username}</span>}
      {postedAt && <span className="text-gray-500">· {formatTimestamp(postedAt)}</span>}
    </div>
  );
}

/** The post a lead quotes, nested in it as on X. */
function QuotedPost({ context }: Readonly<{ context: ProspectLeadContext }>) {
  const name = context.authorName || context.author;
  return (
    <div className="mt-3 rounded-xl border border-gray-200 p-3">
      <div className="flex items-center gap-2">
        <Avatar size={20} alt={name || 'Quoted post'} label={initial(name)} />
        <PostByline name={context.authorName} username={context.author} />
      </div>
      <p className="mt-1 line-clamp-6 whitespace-pre-line break-words text-sm text-gray-800">
        {context.text}
      </p>
    </div>
  );
}

/** The post a lead replies to, above it with a thread line, as on X. */
function ParentPost({ context }: Readonly<{ context: ProspectLeadContext }>) {
  const name = context.authorName || context.author;
  return (
    <div className="flex gap-3">
      <div className="flex flex-col items-center">
        <Avatar size={36} alt={name || 'Parent post'} label={initial(name)} />
        <div className="mt-1 w-0.5 flex-1 bg-gray-200" />
      </div>
      <div className="min-w-0 flex-1 pb-4">
        <PostByline name={context.authorName} username={context.author} />
        <p className="mt-1 line-clamp-6 whitespace-pre-line break-words text-sm text-gray-700">
          {context.text}
        </p>
      </div>
    </div>
  );
}

/**
 * One of a person's leads as a white card: Claude's read of it across the
 * top, then the post as it looks on X, with the words that made it a lead
 * marked.
 */
function LeadPost({ lead, showStatus }: Readonly<{ lead: ProspectLead; showStatus: boolean }>) {
  const { author, context } = lead;
  const marked = lead.evidenceQuote ? splitOnQuote(lead.text, lead.evidenceQuote) : null;
  const name = author.name || author.username;
  return (
    <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
      <div className="border-b border-gray-100 bg-primary-50/50 px-4 py-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <p className="min-w-0 flex-1 text-sm font-medium text-gray-900">{lead.researchArea}</p>
          <div className="flex items-center gap-2">
            {showStatus && lead.status !== 'new' && <Badge>{STATUS_LABEL[lead.status]}</Badge>}
            <Badge variant={lead.signal === 'wish' ? 'primary' : 'default'}>
              {SIGNAL_LABEL[lead.signal]}
            </Badge>
          </div>
        </div>
        {lead.summary && <p className="mt-1 text-sm text-gray-600">{lead.summary}</p>}
        {lead.evidenceQuote && !marked && (
          <blockquote className="mt-2 whitespace-pre-line border-l-2 border-amber-300 pl-3 text-sm italic text-gray-700">
            {lead.evidenceQuote}
          </blockquote>
        )}
      </div>

      <div className="p-4">
        {context?.kind === 'reply' && context.text && <ParentPost context={context} />}
        <div className="flex gap-3">
          <Avatar
            size={36}
            src={author.avatarUrl || undefined}
            alt={name}
            label={author.avatarUrl ? undefined : initial(name)}
          />
          <div className="min-w-0 flex-1">
            <PostByline
              name={author.name}
              username={author.username}
              verified={author.verified}
              postedAt={lead.postedAt}
            />
            {context?.kind === 'reply' && context.author && (
              <p className="text-xs text-gray-500">Replying to @{context.author}</p>
            )}
            <p className="mt-1 whitespace-pre-line break-words text-sm text-gray-900">
              {marked ? (
                <>
                  {marked[0]}
                  <mark className="rounded-sm bg-amber-100 px-0.5 text-inherit">{marked[1]}</mark>
                  {marked[2]}
                </>
              ) : (
                lead.text
              )}
            </p>
            {context?.kind === 'quote' && context.text && <QuotedPost context={context} />}
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-500">
              <span className="inline-flex items-center gap-1">
                <Heart className="h-3.5 w-3.5" aria-hidden />
                {formatFollowers(lead.likes)}
                <span className="sr-only">likes</span>
              </span>
              {isXUrl(lead.url) && (
                <a
                  href={lead.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-primary-600 hover:underline"
                >
                  View on X
                  <ExternalLink className="h-3 w-3" aria-hidden />
                </a>
              )}
              <span className="ml-auto">{FOUND_BY_LABEL[lead.source]}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * One person and their leads on a grey panel: who they are and what to do
 * about them along the top, then their posts as white cards, in the list's
 * order (best or newest first). The first is shown, the rest fold away.
 * Marking them contacted or dismissed marks every lead of theirs. Everything
 * from X is strangers' text, so it is only ever rendered as plain text.
 */
export function ProspectPersonCard({
  person,
  isSaving,
  onStatusChange,
}: Readonly<ProspectPersonCardProps>) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [first, ...rest] = person.leads;
  // Who they are now: as of their newest lead.
  const latest = person.leads.reduce((a, b) => (b.foundAt > a.foundAt ? b : a), first);
  if (!first) return null;
  const { author } = latest;
  const name = author.name || author.username;
  const kind = authorKindLabel(latest.authorKind);
  const hasNew = person.leads.some((lead) => lead.status === 'new');
  const allDismissed = person.leads.every((lead) => lead.status === 'dismissed');
  // Mixed statuses only happen when the person has new leads since a change.
  const mixed = new Set(person.leads.map((lead) => lead.status)).size > 1;
  const shown = isExpanded ? person.leads : [first];

  return (
    <article className="rounded-2xl bg-gray-100 p-4">
      <header className="flex flex-wrap items-start gap-3">
        <Avatar
          size={48}
          className="bg-white"
          src={author.avatarUrl || undefined}
          alt={name}
          label={author.avatarUrl ? undefined : initial(name)}
        />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline gap-x-2">
            <span className="text-base font-semibold text-gray-900">{name}</span>
            <a
              href={xProfileUrl(author.username)}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm text-gray-500 hover:text-primary-600"
            >
              @{author.username}
            </a>
          </div>
          <div className="mt-0.5 text-xs text-gray-500">
            {formatFollowers(author.followers)} followers
            {kind && ` · ${kind}`}
          </div>
          {author.bio && (
            <p className="mt-1 line-clamp-2 whitespace-pre-line text-xs text-gray-600">
              {author.bio}
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2">
          {person.contactedAt && <Badge>Contacted {formatTimestamp(person.contactedAt)}</Badge>}
          {allDismissed && <Badge>Dismissed</Badge>}
          {hasNew ? (
            <>
              <Button
                variant="outlined"
                size="sm"
                className="bg-white"
                disabled={isSaving}
                onClick={() => onStatusChange(person, 'contacted')}
              >
                Mark contacted
              </Button>
              <Button
                variant="ghost"
                size="sm"
                disabled={isSaving}
                onClick={() => onStatusChange(person, 'dismissed')}
              >
                Dismiss
              </Button>
            </>
          ) : (
            <Button
              variant="ghost"
              size="sm"
              disabled={isSaving}
              onClick={() => onStatusChange(person, 'new')}
            >
              Move back to new
            </Button>
          )}
        </div>
      </header>

      <div className="mt-4 space-y-3">
        {shown.map((lead) => (
          <LeadPost key={lead.id} lead={lead} showStatus={mixed} />
        ))}
      </div>

      {rest.length > 0 && (
        <Button
          variant="ghost"
          size="sm"
          className="mt-2 gap-1 px-0"
          onClick={() => setIsExpanded((value) => !value)}
          aria-expanded={isExpanded}
        >
          {isExpanded ? (
            <>
              Show fewer posts
              <ChevronUp className="h-4 w-4" aria-hidden />
            </>
          ) : (
            <>
              {rest.length} more {rest.length === 1 ? 'post' : 'posts'}
              <ChevronDown className="h-4 w-4" aria-hidden />
            </>
          )}
        </Button>
      )}
    </article>
  );
}
