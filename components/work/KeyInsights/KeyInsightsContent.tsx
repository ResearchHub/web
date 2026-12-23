'use client';

import { useId, useState, type ReactNode } from 'react';
import {
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronUp,
  Flag,
  UserCheck,
  UserRound,
} from 'lucide-react';
import { CountBadge } from '@/components/ui/CountBadge';
import type { KeyInsightsEditor } from '@/hooks/useKeyInsightsEditor';
import type { KeyInsightCheck, KeyInsightFact, KeyInsightItem } from '@/types/aiPeerReview';
import { cn } from '@/utils/styles';
import { CheckingDot } from './CheckingDot';
import { IN_REVIEW_SWATCH, KeyInsightsBar } from './KeyInsightsBar';
import {
  EditableFact,
  EditorError,
  FixSuggestion,
  RemoveButton,
  RestoreButton,
} from './KeyInsightsEditorControls';
import { PointKindIcon } from './PointKindIcon';
import {
  decidedChecks,
  inactiveNote,
  plural,
  verdictCounts,
  VERDICT_LABELS,
  type KeyInsightsView,
} from './keyInsights';

export type KeyInsightsTab = 'reviews' | 'bounties';

/** The card's title row: the title, a flashing dot during a re-run, and a control at the right. */
export function KeyInsightsHeader({
  as: Title = 'h2',
  action,
  badge,
  isUpdating,
}: {
  /** `span` inside a button, where a heading is not allowed. */
  as?: 'h2' | 'span';
  action?: ReactNode;
  /** Beside the title, such as the AI review's verdict. */
  badge?: ReactNode;
  isUpdating?: boolean;
}) {
  // A heading cannot sit in a span, nor a div in a button.
  const Row = Title === 'h2' ? 'div' : 'span';
  return (
    <Row className="flex items-center justify-between gap-3 px-4 pt-3.5">
      <Row className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1.5">
        <Title className="text-base font-semibold text-gray-900">Key insights</Title>
        {badge}
        {isUpdating && (
          <span role="status" className="inline-flex items-center gap-1.5 text-xs text-primary-800">
            <CheckingDot />
            Checking
          </span>
        )}
      </Row>
      {action}
    </Row>
  );
}

/**
 * How many strengths and concerns, and how many points are with reviewers.
 * While some are, "0 concerns" is left out: the ones in review may become it.
 */
export function KeyInsightsCounts({
  view,
  className,
}: {
  view: KeyInsightsView;
  className?: string;
}) {
  const { strengths, weaknesses, inReview } = view;
  if (strengths.length + weaknesses.length + inReview.length === 0) return null;
  return (
    <span
      className={cn(
        'flex flex-wrap items-center gap-x-4 gap-y-0.5 text-[13px] leading-[18px] text-gray-700',
        className
      )}
    >
      <span className="inline-flex items-center gap-1.5">
        <ArrowUpRight
          aria-hidden="true"
          strokeWidth={2.6}
          className="h-[13px] w-[13px] text-teal-700"
        />
        <span>
          <span className="font-semibold text-gray-900">{strengths.length}</span>{' '}
          {strengths.length === 1 ? 'strength' : 'strengths'}
        </span>
      </span>
      {inReview.length > 0 && (
        <span className="inline-flex items-center gap-1.5 font-semibold text-primary-800">
          <span
            aria-hidden="true"
            className="h-2 w-3 rounded-sm"
            style={{ background: IN_REVIEW_SWATCH }}
          />
          {inReview.length} in review
        </span>
      )}
      {showsConcernCount(view) && (
        <span className="inline-flex items-center gap-1.5">
          <Flag aria-hidden="true" strokeWidth={2.6} className="h-[13px] w-[13px] text-amber-700" />
          <span>
            <span className="font-semibold text-gray-900">{weaknesses.length}</span>{' '}
            {weaknesses.length === 1 ? 'concern' : 'concerns'}
          </span>
        </span>
      )}
    </span>
  );
}

function showsConcernCount(view: KeyInsightsView): boolean {
  return view.weaknesses.length > 0 || view.inReview.length === 0;
}

/** The counts in words, for screen readers. */
function countsLabel(view: KeyInsightsView): string {
  const parts = [plural(view.strengths.length, 'strength', 'strengths')];
  if (view.inReview.length > 0) parts.push(`${view.inReview.length} in review`);
  if (showsConcernCount(view)) {
    parts.push(plural(view.weaknesses.length, 'concern', 'concerns'));
  }
  return `${parts.join(', ')}.`;
}

/** The summary, the balance bar and the counts, at the top of the tab. */
export function KeyInsightsSummary({ view }: { view: KeyInsightsView }) {
  const pointCount = view.strengths.length + view.inReview.length + view.weaknesses.length;

  return (
    <div className="flex flex-col gap-3 px-4 pb-4 pt-3">
      {view.summaryFirst && (
        <p className="text-pretty text-base font-medium leading-normal text-gray-900">
          {view.summaryFirst}
          {/* Two sentences on wider screens; the first alone on a phone. */}
          {view.summarySecond && (
            <span className="hidden mobile:inline"> {view.summarySecond}</span>
          )}
        </p>
      )}
      {pointCount > 0 && (
        <div className="flex flex-col gap-1.5">
          <KeyInsightsBar
            strengths={view.strengths}
            inReview={view.inReview}
            weaknesses={view.weaknesses}
            label={countsLabel(view)}
          />
          <KeyInsightsCounts view={view} className="justify-between" />
        </div>
      )}
    </div>
  );
}

/** The review bounty the points in review belong to; `null` once it is closed or unknown. */
export interface KeyInsightsBounty {
  label: string;
}

interface KeyInsightsDetailsProps {
  view: KeyInsightsView;
  facts: KeyInsightFact[];
  /** "Nov 12 · updated Nov 19" */
  stamp: string;
  bounty: KeyInsightsBounty | null;
  onShowTab: (tab: KeyInsightsTab) => void;
  /** Editors and authors with the editor flow on; `null` for everyone else. */
  editor?: KeyInsightsEditor | null;
}

/** Everything under the summary: facts, review progress, the points. */
export function KeyInsightsDetails({
  view,
  facts,
  stamp,
  bounty,
  onShowTab,
  editor = null,
}: KeyInsightsDetailsProps) {
  const showStrip = view.stage === 'review' && bounty !== null;
  const editsPoints = editor?.canEditPoints ? editor : null;
  const rowProps = { onShowTab, editor: editsPoints };
  return (
    <div>
      {editor && <EditorError message={editor.error} />}
      <div className="flex flex-col gap-4 border-t border-gray-100 px-4 pb-0.5">
        {facts.length > 0 && (
          <dl className="mt-4 grid grid-cols-2 gap-2 mobile:grid-cols-4">
            {facts.map((fact) =>
              editor?.canEditFacts && EDITABLE_FACTS.includes(fact.label) ? (
                <EditableFact key={fact.label} fact={fact} editor={editor} />
              ) : (
                <div key={fact.label} className="flex flex-col rounded-lg bg-gray-50 px-3 py-2">
                  <dt className="text-xs text-gray-600">{fact.label}</dt>
                  <dd className="text-[15px] font-semibold leading-[22px] text-gray-900">
                    {fact.value}
                  </dd>
                </div>
              )
            )}
          </dl>
        )}

        {showStrip && (
          <ReviewStrip count={view.inReview.length} bounty={bounty} onShowTab={onShowTab} />
        )}

        <div className={cn('flex flex-col', facts.length === 0 && !showStrip && 'mt-4')}>
          <InsightGroup title="Strengths" items={view.strengths} {...rowProps} />
          <InsightGroup title="Concerns" items={view.weaknesses} {...rowProps} />
          <InsightGroup title="In review" items={view.inReview} {...rowProps} />
        </div>

        <Collapsed
          summary={`${plural(view.notConfirmed.length, 'point was', 'points were')} not confirmed by reviewers`}
          items={view.notConfirmed}
          onShowTab={onShowTab}
        />
        <Collapsed
          summary={`Inactive (${view.inactive.length})`}
          items={view.inactive}
          onShowTab={onShowTab}
          editor={editsPoints}
          inactive
        />
        {/* Only editors are sent the points an editor removed. */}
        <InsightGroup title="Removed" items={view.removed} {...rowProps} inactive />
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

const EDITABLE_FACTS = ['Runs', 'Tests'];

/** While points are with reviewers: how many, and the bounty that asks about them. */
function ReviewStrip({
  count,
  bounty,
  onShowTab,
}: {
  count: number;
  bounty: KeyInsightsBounty;
  onShowTab: (tab: KeyInsightsTab) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2.5 rounded-lg border border-primary-200 bg-primary-50 px-3.5 py-3">
      <span
        aria-hidden="true"
        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-primary-700"
      >
        <UserCheck className="h-4 w-4" />
      </span>
      <span className="min-w-0 flex-[1_1_180px] text-sm font-semibold text-gray-900">
        {plural(count, 'point', 'points')} in review
      </span>
      <button
        type="button"
        onClick={() => onShowTab('bounties')}
        className="whitespace-nowrap text-[13px] font-semibold text-primary-600 hover:text-primary-700"
      >
        {bounty.label}
      </button>
    </div>
  );
}

function InsightGroup({
  title,
  items,
  onShowTab,
  editor,
  inactive = false,
}: {
  title: string;
  items: KeyInsightItem[];
  onShowTab: (tab: KeyInsightsTab) => void;
  editor: KeyInsightsEditor | null;
  inactive?: boolean;
}) {
  if (items.length === 0) return null;
  return (
    <section className="mb-3.5 flex flex-col">
      <h3 className="flex items-center gap-1.5 pb-2 text-sm font-semibold text-gray-900">
        {title}
        <CountBadge count={items.length} />
      </h3>
      <ul>
        {items.map((item) => (
          <InsightRow
            key={item.id}
            item={item}
            onShowTab={onShowTab}
            editor={editor}
            inactive={inactive}
          />
        ))}
      </ul>
    </section>
  );
}

const CHIPS = {
  in_review: {
    text: 'In review',
    Icon: UserCheck,
    className: 'border-primary-300 bg-primary-50 text-primary-800',
  },
  confirmed: {
    text: 'Confirmed by reviewers',
    Icon: Check,
    className: 'border-primary-300 bg-primary-50 text-primary-800',
  },
  not_confirmed: {
    text: 'Not confirmed',
    Icon: null,
    className: 'border-gray-300 bg-gray-50 text-gray-700',
  },
} as const;

const REMOVABLE = ['clear', 'needs_review', 'in_review'];

function chipFor(item: KeyInsightItem): keyof typeof CHIPS | null {
  if (item.inactiveReason || item.state === 'removed') return null;
  if (item.state === 'in_review') return 'in_review';
  if (item.state === 'confirmed') return 'confirmed';
  if (item.state === 'not_confirmed') return 'not_confirmed';
  return null;
}

function InsightRow({
  item,
  onShowTab,
  editor = null,
  inactive = false,
}: {
  item: KeyInsightItem;
  onShowTab: (tab: KeyInsightsTab) => void;
  editor?: KeyInsightsEditor | null;
  inactive?: boolean;
}) {
  const isStrength = item.itemType === 'strength';
  const chipKey = chipFor(item);
  const chip = chipKey ? CHIPS[chipKey] : null;
  const checks = decidedChecks(item);
  const label = item.label.trim();
  const description = item.description !== item.label ? item.description.trim() : '';

  return (
    <li className="flex gap-2.5 border-t border-gray-100 py-3">
      <PointKindIcon kind={item.itemType} muted={inactive} />
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <span
            className={cn(
              'text-[15px] font-semibold leading-[26px]',
              inactive ? 'text-gray-600' : 'text-gray-900',
              item.state === 'removed' && 'line-through'
            )}
          >
            <span className="sr-only">{isStrength ? 'Strength: ' : 'Concern: '}</span>
            {label || description}
          </span>
          {chip && (
            <span
              className={cn(
                'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2 py-0.5 text-xs font-medium',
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
        {inactive && inactiveNote(item) && (
          <p className="text-xs leading-4 text-gray-500">{inactiveNote(item)}</p>
        )}
        {/* What in the update fixed it, so an editor can check it and restore it if wrong. */}
        {inactive && item.inactiveReason === 'resolved' && item.fixNote && (
          <p className="text-pretty border-l-2 border-gray-200 pl-2.5 text-xs leading-[18px] text-gray-600">
            {item.fixNote}
          </p>
        )}
        {checks.length > 0 && <Answers checks={checks} onShowTab={onShowTab} />}
        {editor && !inactive && item.fixSuggestedAt && (
          <FixSuggestion item={item} editor={editor} />
        )}
        {editor && !inactive && REMOVABLE.includes(item.state) && (
          <RemoveButton item={item} editor={editor} />
        )}
        {editor && inactive && <RestoreButton item={item} editor={editor} />}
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

function ReviewerFace({ check }: { check: KeyInsightCheck }) {
  if (check.reviewer?.profileImage) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={check.reviewer.profileImage}
        alt=""
        className="h-[22px] w-[22px] shrink-0 rounded-full object-cover"
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className="inline-flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full bg-amber-100 text-[9px] font-bold text-amber-800"
    >
      {check.reviewer ? initials(check.reviewer.name) : <UserRound className="h-3 w-3" />}
    </span>
  );
}

/**
 * The reviewers' answers under a decided point: every verdict counted, then
 * one line per answer, the AI's summary where one was written, else the
 * verdict with a link to the review.
 */
function Answers({
  checks,
  onShowTab,
}: {
  checks: KeyInsightCheck[];
  onShowTab: (tab: KeyInsightsTab) => void;
}) {
  return (
    <div className="flex flex-col gap-2 rounded-md bg-gray-50 px-2.5 py-2">
      <span className="text-xs leading-4 text-gray-600">{verdictCounts(checks)}</span>
      <ul className="flex flex-col gap-2">
        {checks.map((check, index) => {
          const name = check.reviewer?.name ?? 'A reviewer';
          return (
            <li key={check.commentId ?? `check-${index}`} className="flex gap-2">
              <ReviewerFace check={check} />
              <p className="min-w-0 flex-1 text-pretty text-[13px] leading-[19px] text-gray-700">
                <span className="font-semibold text-gray-900">
                  {name} · {VERDICT_LABELS[check.verdict]}
                  {check.summary ? ':' : ''}
                </span>{' '}
                {check.summary ?? (
                  <button
                    type="button"
                    onClick={() => onShowTab('reviews')}
                    className="font-semibold text-primary-600 hover:text-primary-700"
                  >
                    Read the review
                  </button>
                )}
              </p>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** A group behind a chevron: points not confirmed, or the Inactive group. */
function Collapsed({
  summary,
  items,
  onShowTab,
  editor = null,
  inactive = false,
}: {
  summary: string;
  items: KeyInsightItem[];
  onShowTab: (tab: KeyInsightsTab) => void;
  editor?: KeyInsightsEditor | null;
  inactive?: boolean;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const listId = useId();
  if (items.length === 0) return null;

  return (
    <div className="mb-3.5 flex flex-col">
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls={listId}
        onClick={() => setIsOpen((open) => !open)}
        className="flex w-full items-center justify-between gap-3 rounded-lg bg-gray-50 px-3 py-2.5 text-left text-[13px] leading-[18px] text-gray-700 hover:bg-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
      >
        <span className="font-semibold text-gray-900">{summary}</span>
        {isOpen ? (
          <ChevronUp className="h-4 w-4 shrink-0 text-gray-500" aria-hidden="true" />
        ) : (
          <ChevronDown className="h-4 w-4 shrink-0 text-gray-500" aria-hidden="true" />
        )}
      </button>
      <ul id={listId} hidden={!isOpen}>
        {items.map((item) => (
          <InsightRow
            key={item.id}
            item={item}
            onShowTab={onShowTab}
            editor={editor}
            inactive={inactive}
          />
        ))}
      </ul>
    </div>
  );
}
