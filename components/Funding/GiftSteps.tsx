'use client';

import { useEffect, useState } from 'react';
import { ArrowUpRight, Check, Copy } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { CONCIERGE } from '@/constants/concierge';
import { cn } from '@/utils/styles';
import { RESEARCHHUB_FUND_URL } from './lib/constants';

/**
 * The parts of a screen that walks a donor through sending a gift from elsewhere, a DAF grant
 * or a wire: a summary, numbered steps, fields to copy, and a call with our team as the other way.
 */

/**
 * Where a DAF gift or wire goes: the ResearchHub Charitable Fund, linked to its page at Endaoment,
 * the 501(c)(3) that holds it. Worded so ResearchHub isn't taken for the nonprofit.
 */
export function CharitableFundLine({ prefix = 'It goes to' }: Readonly<{ prefix?: string }>) {
  return (
    <span>
      {prefix} the{' '}
      <a
        href={RESEARCHHUB_FUND_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="font-medium text-gray-900 underline decoration-gray-300 underline-offset-2 hover:decoration-gray-500"
      >
        ResearchHub Charitable Fund
      </a>
      , held by Endaoment, a 501(c)(3).
    </span>
  );
}

/** How long a copy button shows its check. */
const COPIED_MS = 2000;

export function GiftSummary({
  icon,
  title,
  children,
}: Readonly<{ icon: React.ReactNode; title: string; children: React.ReactNode }>) {
  return (
    <div className="flex items-center gap-3 rounded-xl bg-gray-50 p-3">
      {icon}
      <div className="min-w-0">
        <p className="font-semibold text-gray-900">{title}</p>
        {/* A div, so the line can hold a tooltip. */}
        <div className="text-xs text-gray-600">{children}</div>
      </div>
    </div>
  );
}

export function GiftStep({
  number,
  title,
  children,
}: Readonly<{ number: number; title: string; children?: React.ReactNode }>) {
  return (
    <li className="flex gap-3">
      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gray-100 text-xs font-semibold text-gray-700">
        {number}
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-medium text-gray-900">{title}</p>
        {children}
      </div>
    </li>
  );
}

export interface CopyField {
  label: string;
  value: string;
  /** What goes on the clipboard, when it differs from what's shown. */
  copyValue?: string;
  hint?: string;
}

export function CopyFields({ fields }: Readonly<{ fields: CopyField[] }>) {
  const [copiedLabel, setCopiedLabel] = useState<string | null>(null);

  useEffect(() => {
    if (!copiedLabel) return;
    const timer = window.setTimeout(() => setCopiedLabel(null), COPIED_MS);
    return () => window.clearTimeout(timer);
  }, [copiedLabel]);

  const copyField = (label: string, value: string) =>
    navigator.clipboard.writeText(value).then(
      () => setCopiedLabel(label),
      () => toast.error("Couldn't copy. Select the text and copy it instead.")
    );

  return (
    <dl className="mt-3 space-y-2">
      {fields.map(({ label, value, copyValue, hint }) => {
        const isCopied = copiedLabel === label;
        return (
          <div
            key={label}
            className="flex items-center justify-between gap-3 rounded-lg border border-gray-200 px-3 py-2"
          >
            <div className="min-w-0">
              <dt className="text-xs text-gray-500">{label}</dt>
              <dd className="break-words font-medium text-gray-900">{value}</dd>
              {hint && <dd className="mt-0.5 text-xs text-gray-500">{hint}</dd>}
            </div>
            <Button
              type="button"
              variant="outlined"
              size="sm"
              aria-label={isCopied ? `${label} copied` : `Copy ${label}`}
              className={cn('h-8 shrink-0 gap-1 px-2.5', isCopied && 'text-green-700')}
              onClick={() => copyField(label, copyValue ?? value)}
            >
              {isCopied ? (
                <Check className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Copy className="h-4 w-4" aria-hidden="true" />
              )}
              {isCopied ? 'Copied' : 'Copy'}
            </Button>
          </div>
        );
      })}
    </dl>
  );
}

/** A call with our chief of staff, offered as a person rather than a link. */
export function CallCard({ onBook }: Readonly<{ onBook?: () => void }>) {
  return (
    <a
      href={CONCIERGE.bookingUrl}
      target="_blank"
      rel="noopener noreferrer"
      onClick={onBook}
      className="mt-3 flex items-center gap-3 rounded-xl border border-gray-200 px-3 py-2.5 transition-colors hover:border-primary-200 hover:bg-primary-50/40"
    >
      <Avatar src={CONCIERGE.avatarUrl} alt={CONCIERGE.name} size={36} />
      <span className="min-w-0 flex-1 text-sm font-medium text-gray-900">
        Book a 15-minute call with {CONCIERGE.name}
      </span>
      <ArrowUpRight className="h-4 w-4 shrink-0 text-gray-400" aria-hidden="true" />
    </a>
  );
}

/** A call with us, offered under "OR" as the other way to give than the steps above it. */
export function TalkToUsAlternative({ onBook }: Readonly<{ onBook?: () => void }>) {
  return (
    <>
      <div className="flex items-center gap-3 text-xs font-medium text-gray-400">
        <span className="h-px flex-1 bg-gray-200" aria-hidden="true" />
        OR
        <span className="h-px flex-1 bg-gray-200" aria-hidden="true" />
      </div>
      <section className="text-sm text-gray-600">
        <p className="font-medium text-gray-900">Talk to us</p>
        <p className="mt-0.5">
          We can guide you through the process over a call with our chief of staff
        </p>
        <CallCard onBook={onBook} />
      </section>
    </>
  );
}
