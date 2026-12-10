import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { AuthorTooltip } from '@/components/ui/AuthorTooltip';
import { Avatar } from '@/components/ui/Avatar';
import { Tooltip } from '@/components/ui/Tooltip';
import { cn } from '@/utils/styles';
import { buildAuthorUrl } from '@/utils/url';
import {
  deadlinePhrase,
  formatDate,
  formatUsd,
  poolPercent,
  type Backer,
  type RfpView,
} from '../data/rfp';
import { AddToPoolButton } from './OrchActions';

function poolFacts(rfp: RfpView) {
  const pool = rfp;
  const pct = poolPercent(rfp);
  const backersLabel = `${pool.backerCount} ${pool.backerCount === 1 ? 'backer' : 'backers'}`;
  return { rfp, pool, pct, backersLabel };
}

/** Progress toward the goal; a sliver always shows once anyone has given. */
export function PoolBar({ rfp, className }: { rfp: RfpView; className?: string }) {
  const { pool, pct } = poolFacts(rfp);
  const shown = pct > 0 ? Math.max(pct, 1.5) : 0;
  return (
    <div
      role="img"
      aria-label={`${formatUsd(pool.raisedUsd)} raised of a ${formatUsd(pool.goalUsd)} goal`}
      className={cn(
        'h-2.5 overflow-hidden rounded-full bg-[rgb(var(--o-text-rgb)/0.1)]',
        className
      )}
    >
      <span
        className="block h-full rounded-full bg-[var(--o-gold)]"
        style={{ width: `${shown}%` }}
      />
    </div>
  );
}

/** A backer's name and what they have given, on one line. */
function BackerLine({ backer }: Readonly<{ backer: Backer }>) {
  return (
    <span className="flex min-w-0 flex-1 items-center justify-between gap-3 whitespace-nowrap">
      <span className="truncate">{backer.name}</span>
      <span className="tabular-nums text-gray-500">{formatUsd(backer.amountUsd)}</span>
    </span>
  );
}

/**
 * The backers' faces, overlapping, largest first, up to `max`; the rest are
 * counted in a +N chip. Hovering a face shows the backer's author card with
 * what they gave below it, and hovering the chip lists everyone else with
 * theirs. Tooltips open above the row so they never cover the next face.
 */
export function BackerFaces({ rfp, size, max = 10 }: { rfp: RfpView; size: number; max?: number }) {
  const { pool } = poolFacts(rfp);
  if (pool.backers.length === 0) return null;
  const shown = pool.backers.slice(0, max);
  const rest = pool.backers.slice(max);
  return (
    <span className="flex shrink-0 -space-x-2">
      {shown.map((b) => (
        <span
          key={b.id}
          className="relative flex rounded-full ring-2 ring-[var(--o-ink)] hover:z-10"
        >
          <AuthorTooltip
            authorId={b.authorId}
            placement="top"
            footer={
              <div className="flex items-center justify-between border-t border-gray-200 px-4 py-2.5 text-sm">
                <span className="text-gray-500">Contributed</span>
                <span className="font-semibold tabular-nums text-gray-900">
                  {formatUsd(b.amountUsd)}
                </span>
              </div>
            }
          >
            <Avatar
              src={b.avatarUrl}
              alt={b.name}
              size={size}
              authorId={b.authorId}
              disableTooltip
            />
          </AuthorTooltip>
        </span>
      ))}
      {rest.length > 0 && (
        <span className="relative flex rounded-full ring-2 ring-[var(--o-ink)]">
          <Tooltip
            content={
              <ul className="max-h-72 space-y-1.5 overflow-y-auto text-left text-xs">
                {rest.map((b) => (
                  <li key={b.id} className="flex items-center gap-2">
                    <Avatar src={b.avatarUrl} alt={b.name} size={20} disableTooltip />
                    <BackerLine backer={b} />
                  </li>
                ))}
              </ul>
            }
            position="top"
            width="w-64"
            wrapperAs="span"
          >
            <span
              className="flex items-center justify-center rounded-full bg-[var(--o-ink2)] text-[10px] font-semibold tabular-nums text-[var(--o-soft)]"
              style={{ width: size, height: size }}
            >
              +{rest.length}
            </span>
          </Tooltip>
        </span>
      )}
    </span>
  );
}

/** Whole days from now to the end of `iso` (UTC), never below zero. */
export function daysLeft(iso: string): number {
  const end = Date.parse(`${iso}T23:59:59Z`);
  return Math.max(0, Math.ceil((end - Date.now()) / 86_400_000));
}

/**
 * The funding pool beside the proposals: raised against the goal, what the
 * pool pays for, the top backers, and the button to add to it, from the
 * grant's `fundingPool`.
 */
export function PoolPanel({ rfp }: { rfp: RfpView }) {
  const { pool, pct, backersLabel } = poolFacts(rfp);
  const topBackers = pool.backers.slice(0, 10);
  const more = pool.backerCount - topBackers.length;

  return (
    <aside className="content-md:col-span-5" aria-label="Funding">
      <p className="text-[14px] text-[var(--o-mute)]">Raised so far</p>
      <p className="o-serif mt-1 text-[56px] leading-none tabular-nums">
        {formatUsd(pool.raisedUsd)}
      </p>
      <p className="mt-2 text-[15px] text-[var(--o-soft)]">
        raised toward our {formatUsd(pool.goalUsd)} goal for {formatDate(pool.goalBy)}
      </p>

      <PoolBar rfp={rfp} className="mt-6" />
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[14px] text-[var(--o-soft)]">
        <span className="flex items-center gap-2.5">
          <BackerFaces rfp={rfp} size={26} />
          {pool.backerCount > 0 ? backersLabel : 'Be the first backer'}
        </span>
        <span className="tabular-nums text-[var(--o-mute)]">{Math.round(pct)}%</span>
      </div>

      <p className="mt-5 text-[13.5px] leading-relaxed text-[var(--o-mute)]">
        Many backers, one budget. Every dollar goes to the experiments and theory funded under this
        call, whichever answer they favour.
        {pool.distributedUsd > 0 && ` ${formatUsd(pool.distributedUsd)} allocated so far.`}
      </p>
      <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13.5px] text-[var(--o-mute)]">
        <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-[var(--o-open)]" />
        Proposals {deadlinePhrase(rfp)}
        <span className="whitespace-nowrap">
          <span className="mr-2 opacity-50">·</span>
          Awards {rfp.awardRangeLabel}
        </span>
      </p>

      <div className="mt-7">
        <AddToPoolButton size="lg" className="w-full" />
      </div>
      <p className="mt-3 text-[12.5px] text-[var(--o-mute)]">{pool.taxDeductibleNote}</p>
      {/* The RFP's own page, which /rfp/<id> otherwise redirects away from:
          its full proposal list, details, and the author's and moderators' tools. */}
      {rfp.rfpHref && (
        <Link
          href={rfp.rfpHref}
          className="mt-3 inline-flex items-center gap-1.5 text-[13.5px] font-medium text-[var(--o-gold)] hover:text-[var(--o-text)]"
        >
          View the RFP page
          <ArrowUpRight aria-hidden className="h-3.5 w-3.5" />
        </Link>
      )}

      {topBackers.length > 0 && (
        <div className="o-rule mt-8 border-t pt-5">
          <p className="text-[13px] text-[var(--o-mute)]">Top backers</p>
          <ul className="mt-2 space-y-1">
            {topBackers.map((b) => {
              const row = (
                <>
                  <Avatar src={b.avatarUrl} alt={b.name} size={30} />
                  <span className="min-w-0 flex-1 truncate underline-offset-4 group-hover:underline">
                    {b.name}
                  </span>
                  <span className="tabular-nums text-[var(--o-soft)]">
                    {formatUsd(b.amountUsd)}
                  </span>
                </>
              );
              return (
                <li key={b.id} className="text-[15px]">
                  {/* The whole row goes to the backer's profile, not only the face. */}
                  {b.authorId ? (
                    <Link
                      href={buildAuthorUrl(b.authorId)}
                      prefetch={false}
                      className="group -mx-2 flex items-center gap-3 rounded-lg px-2 py-1 transition-colors hover:bg-[rgb(var(--o-text-rgb)/0.06)]"
                    >
                      {row}
                    </Link>
                  ) : (
                    <div className="flex items-center gap-3 py-1">{row}</div>
                  )}
                </li>
              );
            })}
          </ul>
          {more > 0 && (
            <p className="mt-3 text-[13.5px] text-[var(--o-mute)]">
              and {more} more {more === 1 ? 'backer' : 'backers'}
            </p>
          )}
        </div>
      )}
    </aside>
  );
}
