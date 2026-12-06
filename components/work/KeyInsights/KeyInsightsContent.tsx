'use client';

import { useId, useState, type ReactNode } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronUp,
  Loader2,
  UserCheck,
  UserRound,
} from 'lucide-react';
import { CountBadge } from '@/components/ui/CountBadge';
import type { KeyInsightsEditor } from '@/hooks/useKeyInsightsEditor';
import type { KeyInsightCheck, KeyInsightFact, KeyInsightItem } from '@/types/aiPeerReview';
import { cn } from '@/utils/styles';
import { IN_REVIEW_SWATCH, KeyInsightsBar } from './KeyInsightsBar';
import {
  EditableFact,
  EditedNotice,
  EditorBar,
  EditorError,
  EditorOnlyNote,
  FixSuggestion,
  PointMarks,
  RestoreButton,
} from './KeyInsightsEditorControls';
import {
  decidedChecks,
  inactiveNote,
  plural,
  verdictCounts,
  VERDICT_LABELS,
  type KeyInsightsView,
} from './keyInsights';

export type KeyInsightsTab = 'reviews' | 'bounties';

/** The card's title row: the title, "Updating" during a re-run, and a control at the right. */
export function KeyInsightsHeader({
  action,
  badge,
  isUpdating,
}: {
  action: ReactNode;
  /** Beside the title, such as the AI review's verdict. */
  badge?: ReactNode;
  isUpdating?: boolean;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 px-4 pt-3.5">
      <div className="flex min-w-0 items-center gap-2">
        <h2 className="text-base font-semibold text-gray-900">Key insights</h2>
        {badge}
        {isUpdating && (
          <span role="status" className="inline-flex items-center gap-1 text-xs text-gray-600">
            <Loader2 aria-hidden="true" className="h-3 w-3 animate-spin" />
            Updating
          </span>
        )}
      </div>
      {action}
    </div>
  );
}

/** The summary, the balance bar and the counts: what shows while closed. */
export function KeyInsightsSummary({
  view,
  size = 'main',
}: {
  view: KeyInsightsView;
  size?: 'main' | 'side';
}) {
  const note = view.stage === 'review' ? `${view.inReview.length} in review` : null;
  const pointCount = view.strengths.length + view.inReview.length + view.weaknesses.length;
  const counts = `${plural(view.strengths.length, 'strength', 'strengths')} and ${plural(
    view.weaknesses.length,
    'weakness',
    'weaknesses'
  )}`;

  return (
    <div className="flex flex-col gap-3 px-4 pb-4 pt-3">
      {view.summaryFirst && (
        <p
          className={cn(
            'text-pretty font-medium leading-normal text-gray-900',
            size === 'main' ? 'text-base' : 'line-clamp-4 text-[13.5px]'
          )}
        >
          {view.summaryFirst}
          {/* Two sentences on wider screens; the first alone on a phone. */}
          {view.summarySecond && (
            <span className={size === 'main' ? 'hidden mobile:inline' : undefined}>
              {' '}
              {view.summarySecond}
            </span>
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
                  style={{ background: IN_REVIEW_SWATCH }}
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
  id?: string;
  hidden?: boolean;
}

/** Everything under the summary once opened: facts, review progress, the points. */
export function KeyInsightsDetails({
  view,
  facts,
  stamp,
  bounty,
  onShowTab,
  editor = null,
  id,
  hidden,
}: KeyInsightsDetailsProps) {
  const showStrip = view.stage === 'review' && bounty !== null;
  const editsPoints = editor?.canEditPoints ? editor : null;
  const markedCount = [...view.strengths, ...view.weaknesses].filter(
    (item) => item.state === 'needs_review'
  ).length;
  const rowProps = { onShowTab, editor: editsPoints, canMark: !view.finishedAt };
  return (
    <div id={id} hidden={hidden}>
      {editsPoints && view.editedSince && !view.isUpdating && (
        <EditedNotice editedSince={view.editedSince} editor={editsPoints} />
      )}
      {editsPoints && <EditorOnlyNote />}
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
          <InsightGroup title="Weaknesses" items={view.weaknesses} {...rowProps} />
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
      </div>

      {editsPoints && (
        <EditorBar
          markedCount={markedCount}
          finishedAt={view.finishedAt}
          hasOpenBounty={bounty !== null}
          editor={editsPoints}
        />
      )}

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
  canMark,
}: {
  title: string;
  items: KeyInsightItem[];
  onShowTab: (tab: KeyInsightsTab) => void;
  editor: KeyInsightsEditor | null;
  canMark: boolean;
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
            canMark={canMark}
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

const MARKABLE = ['clear', 'needs_review'];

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
  canMark = false,
  inactive = false,
}: {
  item: KeyInsightItem;
  onShowTab: (tab: KeyInsightsTab) => void;
  editor?: KeyInsightsEditor | null;
  canMark?: boolean;
  inactive?: boolean;
}) {
  const isStrength = item.itemType === 'strength';
  const Icon = isStrength ? ArrowUpRight : ArrowDownRight;
  const chipKey = chipFor(item);
  const chip = chipKey ? CHIPS[chipKey] : null;
  const checks = decidedChecks(item);
  const label = item.label.trim();
  const description = item.description !== item.label ? item.description.trim() : '';

  return (
    <li className="flex gap-2.5 border-t border-gray-100 py-3">
      <span
        aria-hidden="true"
        className={cn(
          'inline-flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-full',
          inactive
            ? 'bg-gray-100 text-gray-500'
            : isStrength
              ? 'bg-teal-100 text-teal-700'
              : 'bg-amber-100 text-amber-700'
        )}
      >
        <Icon className="h-3.5 w-3.5" strokeWidth={2.6} />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <span
            className={cn(
              'text-[15px] font-semibold leading-[26px]',
              inactive ? 'text-gray-600' : 'text-gray-900'
            )}
          >
            <span className="sr-only">{isStrength ? 'Strength: ' : 'Weakness: '}</span>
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
        {checks.length > 0 && <Answers checks={checks} onShowTab={onShowTab} />}
        {editor && !inactive && item.fixSuggestedAt && (
          <FixSuggestion item={item} editor={editor} />
        )}
        {editor && !inactive && canMark && MARKABLE.includes(item.state) && (
          <PointMarks item={item} editor={editor} />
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
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-lg bg-gray-50 px-3 py-2.5 text-[13px] leading-[18px] text-gray-700">
        <span className="font-semibold text-gray-900">{summary}</span>
        <button
          type="button"
          aria-expanded={isOpen}
          aria-controls={listId}
          aria-label={isOpen ? `Collapse ${summary}` : `Expand ${summary}`}
          onClick={() => setIsOpen((open) => !open)}
          className="rounded p-0.5 text-gray-500 hover:bg-gray-100 hover:text-gray-700"
        >
          {isOpen ? (
            <ChevronUp className="h-4 w-4" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
      </div>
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
