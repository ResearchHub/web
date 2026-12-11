'use client';

import { useState } from 'react';
import { ChevronDown, ChevronUp, ExternalLink } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import type { ProspectLead, ProspectLeadStatus, ProspectPerson } from '@/types/prospect';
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

/** One post of a person's: what they want, the words that show it, and what it answers. */
function LeadBody({ lead, showStatus }: Readonly<{ lead: ProspectLead; showStatus: boolean }>) {
  const { context } = lead;
  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <p className="min-w-0 flex-1 text-sm font-medium text-gray-900">{lead.researchArea}</p>
        <div className="flex items-center gap-2">
          {showStatus && lead.status !== 'new' && <Badge>{STATUS_LABEL[lead.status]}</Badge>}
          <Badge variant={lead.signal === 'wish' ? 'primary' : 'default'}>
            {SIGNAL_LABEL[lead.signal]}
          </Badge>
        </div>
      </div>
      {lead.summary && <p className="mt-1 text-sm text-gray-700">{lead.summary}</p>}
      {lead.evidenceQuote && (
        <blockquote className="mt-3 whitespace-pre-line border-l-2 border-primary-300 pl-3 text-sm italic text-gray-700">
          {lead.evidenceQuote}
        </blockquote>
      )}
      {context?.text && (
        <div className="mt-3 rounded-md bg-gray-50 p-3 text-sm">
          <div className="text-xs font-medium text-gray-500">
            {context.kind === 'quote' ? 'Quoting' : 'Replying to'}{' '}
            {context.author ? `@${context.author}` : 'another post'}
          </div>
          <p className="mt-1 whitespace-pre-line text-gray-700">{context.text}</p>
        </div>
      )}
      <div className="mt-2 flex flex-wrap items-center gap-x-2 text-xs text-gray-500">
        <span>Posted {formatTimestamp(lead.postedAt)}</span>
        <span>· {FOUND_BY_LABEL[lead.source]}</span>
        {isXUrl(lead.url) && (
          <>
            <span>·</span>
            <a
              href={lead.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-medium text-primary-600 hover:underline"
            >
              Open post
              <ExternalLink className="h-3 w-3" aria-hidden />
            </a>
          </>
        )}
      </div>
    </div>
  );
}

/**
 * One person and their leads, in the list's order (best or newest first): the
 * first is shown, the rest fold away. Marking them contacted or dismissed marks every lead of theirs.
 * Everything from X is strangers' text, so it is only ever rendered as plain
 * text.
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
  const kind = authorKindLabel(latest.authorKind);
  const hasNew = person.leads.some((lead) => lead.status === 'new');
  const allDismissed = person.leads.every((lead) => lead.status === 'dismissed');
  // Mixed statuses only happen when the person has new leads since a change.
  const mixed = new Set(person.leads.map((lead) => lead.status)).size > 1;
  const shown = isExpanded ? person.leads : [first];

  return (
    <article className="rounded-lg border border-gray-200 bg-white p-4">
      <header className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline gap-x-2">
            <span className="font-semibold text-gray-900">{author.name || author.username}</span>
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
        <div className="flex flex-wrap items-center gap-2">
          {person.contactedAt && <Badge>Contacted {formatTimestamp(person.contactedAt)}</Badge>}
          {allDismissed && <Badge>Dismissed</Badge>}
        </div>
      </header>

      <div className="mt-3 space-y-4 divide-y divide-gray-100 [&>*+*]:pt-4">
        {shown.map((lead) => (
          <LeadBody key={lead.id} lead={lead} showStatus={mixed} />
        ))}
      </div>

      <footer className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          {rest.length > 0 && (
            <Button
              variant="ghost"
              size="sm"
              className="gap-1 px-0"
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
        </div>
        <div className="flex gap-2">
          {hasNew ? (
            <>
              <Button
                variant="outlined"
                size="sm"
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
      </footer>
    </article>
  );
}
