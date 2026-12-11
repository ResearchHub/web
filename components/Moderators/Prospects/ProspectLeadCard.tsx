'use client';

import { ExternalLink } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import type { ProspectLead, ProspectLeadStatus } from '@/types/prospect';
import { formatTimestamp } from '@/utils/date';
import {
  FOUND_BY_LABEL,
  SIGNAL_LABEL,
  authorKindLabel,
  formatFollowers,
  isXUrl,
  xProfileUrl,
} from './prospectLabels';

interface ProspectLeadCardProps {
  lead: ProspectLead;
  /** A status change is being saved: no second one until it is. */
  isSaving: boolean;
  onStatusChange: (lead: ProspectLead, status: ProspectLeadStatus) => void;
}

/**
 * One lead: who posted, what they want, and the words that show it. Everything
 * from X is strangers' text, so it is only ever rendered as plain text.
 */
export function ProspectLeadCard({
  lead,
  isSaving,
  onStatusChange,
}: Readonly<ProspectLeadCardProps>) {
  const { author, context } = lead;
  const kind = authorKindLabel(lead.authorKind);

  return (
    <article className="rounded-lg border border-gray-200 bg-white p-4">
      <header className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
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
        </div>
        <div className="flex items-center gap-2">
          {lead.status !== 'new' && (
            <Badge>{lead.status === 'contacted' ? 'Contacted' : 'Dismissed'}</Badge>
          )}
          <Badge variant={lead.signal === 'wish' ? 'primary' : 'default'}>
            {SIGNAL_LABEL[lead.signal]}
          </Badge>
        </div>
      </header>

      {lead.researchArea && (
        <p className="mt-3 text-sm font-medium text-gray-900">{lead.researchArea}</p>
      )}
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

      <footer className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-x-2 text-xs text-gray-500">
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
        <div className="flex gap-2">
          {lead.status === 'new' ? (
            <>
              <Button
                variant="outlined"
                size="sm"
                disabled={isSaving}
                onClick={() => onStatusChange(lead, 'contacted')}
              >
                Mark contacted
              </Button>
              <Button
                variant="ghost"
                size="sm"
                disabled={isSaving}
                onClick={() => onStatusChange(lead, 'dismissed')}
              >
                Dismiss
              </Button>
            </>
          ) : (
            <Button
              variant="ghost"
              size="sm"
              disabled={isSaving}
              onClick={() => onStatusChange(lead, 'new')}
            >
              Move back to new
            </Button>
          )}
        </div>
      </footer>
    </article>
  );
}
