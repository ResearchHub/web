'use client';

import { useId, useState, type ReactNode } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  Check,
  CircleAlert,
  Sparkles,
  UserCheck,
  UserRound,
} from 'lucide-react';
import { CountBadge } from '@/components/ui/CountBadge';
import type { KeyInsightCheck, KeyInsightFact, KeyInsightItem } from '@/types/aiPeerReview';
import { cn } from '@/utils/styles';
import { IN_REVIEW_SWATCH, KeyInsightsBar } from './KeyInsightsBar';
import {
  REVIEWS_PER_BOUNTY,
  outcomeText,
  plural,
  quotedCheck,
  reviewedByText,
  splitTldr,
  stageNote,
  type KeyInsightsView,
} from './keyInsights';

/** The tabs the insights link to. */
export type KeyInsightsTab = 'reviews' | 'bounties';

/** The card's title row: the title, and a control at the right. */
export function KeyInsightsHeader({ action }: { action: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 px-4 pt-3.5">
      <div className="flex items-center gap-2">
        <Sparkles aria-hidden="true" className="h-[18px] w-[18px] text-primary-600" />
        <h2 className="text-base font-semibold text-gray-900">Key insights</h2>
      </div>
      {action}
    </div>
  );
}

/** The purpose sentence, the balance bar and the counts: what shows while closed. */
export function KeyInsightsSummary({
  view,
  size = 'main',
}: {
  view: KeyInsightsView;
  size?: 'main' | 'side';
}) {
  const note = stageNote(view);
  const [firstSentence, rest] = splitTldr(view.tldr);
  const pointCount = view.strengths.length + view.inReview.length + view.weaknesses.length;
  const counts = `${plural(view.strengths.length, 'strength', 'strengths')} and ${plural(
    view.weaknesses.length,
    'weakness',
    'weaknesses'
  )}`;

  return (
    <div className="flex flex-col gap-3 px-4 pb-4 pt-3">
      {view.tldr && (
        <p
          className={cn(
            'text-pretty font-medium leading-normal text-gray-900',
            size === 'main' ? 'text-base' : 'line-clamp-4 text-[13.5px]'
          )}
        >
          {firstSentence}
          {/* Two sentences on wider screens; the first alone on a phone. */}
          {rest && (
            <span className={size === 'main' ? 'hidden mobile:inline' : undefined}> {rest}</span>
          )}
        </p>
      )}
      {pointCount > 0 && (
        <div className="flex flex-col gap-1.5">
          <KeyInsightsBar
            strengths={view.strengths}
            inReview={view.inReview}
            weaknesses={view.weaknesses}
            label={note ? `${counts}. ${note}.` : `${counts}.`}
          />
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 text-[13px] leading-[18px] text-gray-700">
            <span className="inline-flex items-center gap-1.5">
              <ArrowUpRight
                aria-hidden="true"
                strokeWidth={2.6}
                className="h-[13px] w-[13px] text-teal-700"
              />
              <span>
                <span className="font-semibold text-gray-900">{view.strengths.length}</span>{' '}
                {view.strengths.length === 1 ? 'strength' : 'strengths'}
              </span>
            </span>
            {note && (
              <span
                className={cn(
                  'inline-flex items-center gap-1.5 font-semibold text-primary-800',
                  // Between the counts where there is room; under them where there is not.
                  'order-last w-full',
                  size === 'main' && 'sm:order-none sm:w-auto'
                )}
              >
                <span
                  aria-hidden="true"
                  className="h-2 w-3 rounded-sm"
                  style={{ background: view.stage === 'review' ? IN_REVIEW_SWATCH : '#2563eb' }}
                />
                {note}
              </span>
            )}
            <span className="inline-flex items-center gap-1.5">
              <span>
                <span className="font-semibold text-gray-900">{view.weaknesses.length}</span>{' '}
                {view.weaknesses.length === 1 ? 'weakness' : 'weaknesses'}
              </span>
              <ArrowDownRight
                aria-hidden="true"
                strokeWidth={2.6}
                className="h-[13px] w-[13px] text-amber-700"
              />
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

interface KeyInsightsDetailsProps {
  view: KeyInsightsView;
  facts: KeyInsightFact[];
  /** "Written by AI · Nov 12 · updated Nov 19" */
  stamp: string;
  /** The review bounty's link text, such as "Review bounty · $150". */
  bountyLabel: string;
  onShowTab: (tab: KeyInsightsTab) => void;
  id?: string;
  hidden?: boolean;
}

/** Everything under the summary once opened: facts, review progress, the insights. */
export function KeyInsightsDetails({
  view,
  facts,
  stamp,
  bountyLabel,
  onShowTab,
  id,
  hidden,
}: KeyInsightsDetailsProps) {
  return (
    <div id={id} hidden={hidden}>
      <div className="flex flex-col gap-4 border-t border-gray-100 px-4 pb-0.5">
        {facts.length > 0 && (
          <dl className="mt-4 grid grid-cols-2 gap-2 mobile:grid-cols-4">
            {facts.map((fact) => (
              <div key={fact.label} className="flex flex-col rounded-lg bg-gray-50 px-3 py-2">
                <dt className="text-xs text-gray-600">{fact.label}</dt>
                <dd className="text-[15px] font-semibold leading-[22px] text-gray-900">
                  {fact.value}
                </dd>
              </div>
            ))}
          </dl>
        )}

        <ReviewStrip view={view} bountyLabel={bountyLabel} onShowTab={onShowTab} />

        <div
          className={cn('flex flex-col', facts.length === 0 && view.stage === 'plain' && 'mt-4')}
        >
          <InsightGroup title="Strengths" items={view.strengths} />
          <InsightGroup title="Weaknesses" items={view.weaknesses} />
          <InsightGroup title="In review" items={view.inReview} />
        </div>

        <AdminChecklist items={view.admin} />

        <NotConfirmed items={view.notConfirmed} />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-gray-100 px-4 py-2.5 text-xs text-gray-600">
        <span>{stamp}</span>
        <button
          type="button"
          onClick={() => onShowTab('reviews')}
          className="text-[13px] font-semibold text-primary-600 hover:text-primary-700"
        >
          Read the full AI review
        </button>
      </div>
    </div>
  );
}

/** Where the review bounty stands: insights with reviewers, or what came of them. */
function ReviewStrip({
  view,
  bountyLabel,
  onShowTab,
}: {
  view: KeyInsightsView;
  bountyLabel: string;
  onShowTab: (tab: KeyInsightsTab) => void;
}) {
  if (view.stage === 'plain') return null;
  const inReview = view.stage === 'review';
  const title = inReview
    ? `${plural(view.inReviewCount, 'insight', 'insights')} in review`
    : reviewedByText(view);
  const reviewsIn = Math.min(view.reviewsIn, REVIEWS_PER_BOUNTY);
  const sub = inReview ? `${reviewsIn} of ${REVIEWS_PER_BOUNTY} reviews in` : outcomeText(view);

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2.5 rounded-lg border border-primary-200 bg-primary-50 px-3.5 py-3">
      <span
        aria-hidden="true"
        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-primary-700"
      >
        <UserCheck className="h-4 w-4" />
      </span>
      <div className="flex min-w-0 flex-[1_1_180px] flex-col gap-1.5">
        <div className="flex flex-wrap items-baseline justify-between gap-x-2.5 gap-y-0.5">
          <span className="text-sm font-semibold text-gray-900">{title}</span>
          {sub && <span className="text-[13px] leading-[18px] text-gray-700">{sub}</span>}
        </div>
        {inReview && (
          <div role="img" aria-label={sub} className="flex h-1.5 gap-1">
            {Array.from({ length: REVIEWS_PER_BOUNTY }, (_, i) => (
              <span
                key={i}
                className={cn(
                  'flex-1 rounded-[3px]',
                  i < reviewsIn ? 'bg-primary-600' : 'bg-primary-200'
                )}
              />
            ))}
          </div>
        )}
      </div>
      <button
        type="button"
        onClick={() => onShowTab(inReview ? 'bounties' : 'reviews')}
        className="whitespace-nowrap text-[13px] font-semibold text-primary-600 hover:text-primary-700"
      >
        {inReview ? bountyLabel : 'Read the reviews'}
      </button>
    </div>
  );
}

function InsightGroup({ title, items }: { title: string; items: KeyInsightItem[] }) {
  if (items.length === 0) return null;
  return (
    <section className="mb-3.5 flex flex-col">
      <h3 className="flex items-center gap-1.5 pb-2 text-sm font-semibold text-gray-900">
        {title}
        <CountBadge count={items.length} />
      </h3>
      <ul>
        {items.map((item) => (
          <InsightRow key={item.id} item={item} />
        ))}
      </ul>
    </section>
  );
}

/**
 * The administrative points as a short checklist: in place (strengths) or
 * missing (weaknesses), one line each.
 */
function AdminChecklist({ items }: { items: KeyInsightItem[] }) {
  if (items.length === 0) return null;
  return (
    <section className="mb-3.5 flex flex-col">
      <h3 className="flex items-center gap-1.5 pb-2 text-sm font-semibold text-gray-900">
        Approvals and admin
        <CountBadge count={items.length} />
      </h3>
      <ul className="flex flex-col gap-1.5 rounded-lg bg-gray-50 px-3 py-2.5">
        {items.map((item) => {
          const inPlace = item.itemType === 'strength';
          const Icon = inPlace ? Check : CircleAlert;
          const label = item.label.trim() || item.description.trim();
          return (
            <li key={item.id} className="flex gap-2 text-[13px] leading-[19px]">
              <Icon
                aria-hidden="true"
                strokeWidth={2.6}
                className={cn(
                  'mt-0.5 h-3.5 w-3.5 shrink-0',
                  inPlace ? 'text-teal-700' : 'text-amber-700'
                )}
              />
              <span className="min-w-0 flex-1 text-pretty text-gray-700">
                <span className="sr-only">{inPlace ? 'In place: ' : 'Missing: '}</span>
                <span className="font-semibold text-gray-900">{label}</span>
                {item.section && <span className="text-gray-500"> · {item.section}</span>}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

const CHIPS = {
  confirmed: { text: 'Confirmed by reviewers', Icon: Check, className: 'bg-primary-50' },
  added: { text: 'Added from a review', Icon: UserRound, className: 'bg-primary-50' },
  not_confirmed: {
    text: 'Not confirmed',
    Icon: null,
    className: 'border-gray-300 bg-gray-50 text-gray-700',
  },
} as const;

/** The label an insight carries: only those reviewers decided, or that came from a review. */
function chipFor(item: KeyInsightItem): keyof typeof CHIPS | null {
  // Points with reviewers sit under their own "In review" heading.
  if (item.state === 'not_confirmed') return 'not_confirmed';
  if (item.source === 'review') return 'added';
  if (item.state === 'confirmed') return 'confirmed';
  return null;
}

function InsightRow({ item }: { item: KeyInsightItem }) {
  const isStrength = item.itemType === 'strength';
  const Icon = isStrength ? ArrowUpRight : ArrowDownRight;
  const chipKey = chipFor(item);
  const chip = chipKey ? CHIPS[chipKey] : null;
  const quote = quotedCheck(item);
  const label = item.label.trim();
  const description = item.description !== item.label ? item.description.trim() : '';

  return (
    <li className="flex gap-2.5 border-t border-gray-100 py-3">
      <span
        aria-hidden="true"
        className={cn(
          'inline-flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-full',
          isStrength ? 'bg-teal-100 text-teal-700' : 'bg-amber-100 text-amber-700'
        )}
      >
        <Icon className="h-3.5 w-3.5" strokeWidth={2.6} />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <span className="text-[15px] font-semibold leading-[26px] text-gray-900">
            <span className="sr-only">{isStrength ? 'Strength: ' : 'Weakness: '}</span>
            {label || description}
          </span>
          {chip && (
            <span
              className={cn(
                'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-primary-300 px-2 py-0.5 text-xs font-medium text-primary-800',
                chip.className
              )}
            >
              {chip.Icon && <chip.Icon aria-hidden="true" className="h-3 w-3" strokeWidth={2.6} />}
              {chip.text}
            </span>
          )}
        </div>
        {(label ? description : '') || item.section ? (
          <p className="text-pretty text-[13px] leading-[19px] text-gray-700">
            {label ? description : ''}
            {item.section && (
              <span className="whitespace-nowrap text-gray-500">
                {label && description ? ' · ' : ''}
                {item.section}
              </span>
            )}
          </p>
        ) : null}
        {quote && <ReviewerQuote check={quote} />}
      </div>
    </li>
  );
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');
}

function ReviewerQuote({ check }: { check: KeyInsightCheck }) {
  const name = check.reviewer?.name ?? 'A reviewer';
  return (
    <div className="flex gap-2 rounded-md bg-gray-50 px-2.5 py-2">
      {check.reviewer?.profileImage ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={check.reviewer.profileImage}
          alt=""
          className="h-[22px] w-[22px] shrink-0 rounded-full object-cover"
        />
      ) : (
        <span
          aria-hidden="true"
          className="inline-flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full bg-amber-100 text-[9px] font-bold text-amber-800"
        >
          {check.reviewer ? initials(name) : <UserRound className="h-3 w-3" />}
        </span>
      )}
      <p className="min-w-0 flex-1 text-pretty text-[13px] leading-[19px] text-gray-700">
        <span className="font-semibold text-gray-900">{name}:</span> {check.note}
      </p>
    </div>
  );
}

/** The insights reviewers did not confirm, behind "Show". */
function NotConfirmed({ items }: { items: KeyInsightItem[] }) {
  const [isOpen, setIsOpen] = useState(false);
  const listId = useId();
  if (items.length === 0) return null;

  return (
    <div className="mb-3.5 flex flex-col">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-lg bg-gray-50 px-3 py-2.5 text-[13px] leading-[18px] text-gray-700">
        <span>
          <span className="font-semibold text-gray-900">{items.length}</span>{' '}
          {items.length === 1 ? 'insight was' : 'insights were'} not confirmed by reviewers
        </span>
        <button
          type="button"
          aria-expanded={isOpen}
          aria-controls={listId}
          onClick={() => setIsOpen((open) => !open)}
          className="font-semibold text-primary-600 hover:text-primary-700"
        >
          {isOpen ? 'Hide' : 'Show'}
        </button>
      </div>
      <ul id={listId} hidden={!isOpen}>
        {items.map((item) => (
          <InsightRow key={item.id} item={item} />
        ))}
      </ul>
    </div>
  );
}
