'use client';

import { useEffect, useRef, useState } from 'react';
import { Check, Copy, ExternalLink } from 'lucide-react';
import toast from 'react-hot-toast';
import type { DafPledge } from '@/types/dafPledge';
import { formatCents } from './formatCents';
import { getDafProvider } from './dafProviders';

function CopyRow({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);
  const resetTimeout = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(resetTimeout.current), []);

  const copy = () => {
    navigator.clipboard.writeText(value).then(
      () => {
        setCopied(true);
        toast.success(`${label} copied`);
        clearTimeout(resetTimeout.current);
        resetTimeout.current = setTimeout(() => setCopied(false), 2000);
      },
      () => toast.error('Failed to copy')
    );
  };

  return (
    <div className="flex items-center gap-3 border-b border-gray-100 px-3.5 py-3 last:border-b-0">
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-xs text-gray-500">{label}</span>
        <span className="break-words text-sm font-semibold leading-snug text-gray-900">
          {value}
        </span>
      </div>
      <button
        type="button"
        onClick={copy}
        aria-label={`Copy ${label}`}
        className="flex h-9 w-9 flex-none items-center justify-center rounded-lg border border-gray-200 text-gray-600 transition-colors hover:bg-gray-50"
      >
        {copied ? <Check className="h-4 w-4 text-green-600" /> : <Copy className="h-4 w-4" />}
      </button>
    </div>
  );
}

/** The grant fields, each with a copy button, and who Endaoment is. */
export function DafGrantDetails({ pledge }: { pledge: DafPledge }) {
  return (
    <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
      <CopyRow label="Charity" value={pledge.recipientName} />
      <CopyRow label="EIN" value={pledge.recipientEin} />
      <CopyRow label="Grant purpose" value={pledge.grantPurpose} />
      <CopyRow label="Amount" value={formatCents(pledge.grantAmountCents)} />
      <p className="bg-gray-50 px-3.5 py-2.5 text-xs leading-relaxed text-gray-600">
        Endaoment is the 501(c)(3) that holds the {pledge.fundName}. The ref code is how we credit
        this proposal.
      </p>
    </div>
  );
}

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <li className="flex gap-3">
      <span className="flex h-6 w-6 flex-none items-center justify-center rounded-full bg-primary-50 text-xs font-semibold text-primary-700">
        {n}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <span className="text-sm font-semibold text-gray-900">{title}</span>
        {children}
      </div>
    </li>
  );
}

/**
 * What to do at the donor's provider: copy the fields into a grant, recommend
 * it there, then say it's sent (the caller's button).
 */
export function DafGrantSteps({ pledge }: { pledge: DafPledge }) {
  const provider = getDafProvider(pledge.provider);

  return (
    <ol className="flex flex-col gap-6">
      <Step n={1} title="Copy these into your grant">
        <DafGrantDetails pledge={pledge} />
      </Step>
      <Step n={2} title={`Recommend it at ${provider.shortName}`}>
        {provider.url ? (
          <a
            href={provider.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex w-fit items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            Open {provider.name}
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        ) : (
          <span className="text-sm text-gray-600">
            Sign in where your fund is held and recommend a grant to Endaoment.
          </span>
        )}
      </Step>
      <Step n={3} title="Tell us it's sent">
        <span className="text-sm leading-relaxed text-gray-600">
          We&apos;ll track it for you. It&apos;s added to the proposal&apos;s total once Endaoment
          receives it, usually in 1–3 weeks.
        </span>
      </Step>
    </ol>
  );
}
