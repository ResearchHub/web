import type { JSONContent } from '@tiptap/core';
import { ApiError } from '@/services/types/api';
import type { KeyInsightItemType } from '@/types/aiPeerReview';
import type { CommentContent } from './types';

/**
 * A review on a bounty with key insight points answers the points the
 * reviewer can review: a `sectionHeader` block with the point's id and the
 * reviewer's verdict, then the reviewer's note up to the next header. Skipped
 * points get no block. The backend reads the answers from that doc on save
 * (`key_insight_answers` on the API).
 */

export type PointVerdict = 'agree' | 'partly' | 'disagree';

export const POINT_VERDICTS: { value: PointVerdict; label: string }[] = [
  { value: 'agree', label: 'Valid' },
  { value: 'partly', label: 'Partly valid' },
  { value: 'disagree', label: 'Not valid' },
];

export function verdictLabel(verdict: unknown): string | null {
  return POINT_VERDICTS.find((v) => v.value === verdict)?.label ?? null;
}

/** A point the review bounty asks reviewers to check. */
export interface RequestedPoint {
  id: number;
  label: string;
  question: string | null;
  /** What the AI wrote about the point, for when it has no question. */
  description?: string;
  kind?: KeyInsightItemType;
}

export interface PointAnswer {
  verdict: PointVerdict | null;
  note: string;
  /** The reviewer left this point to others. */
  skipped?: boolean;
}

export type PointAnswers = Record<number, PointAnswer>;

export const EMPTY_ANSWER: PointAnswer = { verdict: null, note: '' };

/** A note is needed for Partly valid and Not valid; Valid can stand alone. */
export function needsNote(verdict: PointVerdict | null): boolean {
  return verdict !== 'agree';
}

export function isAnswered(answer: PointAnswer | undefined): boolean {
  if (!answer?.verdict || answer.skipped) return false;
  return !needsNote(answer.verdict) || answer.note.trim().length > 0;
}

export function isSkipped(answer: PointAnswer | undefined): boolean {
  return !!answer?.skipped;
}

/** A note's paragraphs, with single line breaks kept inside each one. */
function noteNodes(note: string): JSONContent[] {
  return note
    .trim()
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean)
    .map((paragraph) => ({
      type: 'paragraph',
      content: paragraph.split('\n').flatMap((line, i) => {
        const text: JSONContent[] = line ? [{ type: 'text', text: line }] : [];
        return i === 0 ? text : [{ type: 'hardBreak' }, ...text];
      }),
    }));
}

/** The review's doc: one block per answered point, then its note. */
export function buildPointAnswersDoc(
  points: RequestedPoint[],
  answers: PointAnswers
): CommentContent {
  return {
    type: 'doc',
    content: points
      .filter((point) => !isSkipped(answers[point.id]))
      .flatMap((point) => [
        {
          type: 'sectionHeader',
          attrs: {
            sectionId: `point-${point.id}`,
            title: point.label,
            description: point.question ?? '',
            rating: 0,
            keyInsightItemId: point.id,
            verdict: answers[point.id]?.verdict ?? null,
          },
        },
        ...noteNodes(answers[point.id]?.note ?? ''),
      ]),
  } as CommentContent;
}

function docOf(content: unknown): JSONContent | null {
  let value = content;
  if (typeof value === 'string') {
    try {
      value = JSON.parse(value);
    } catch {
      return null;
    }
  }
  if (!value || typeof value !== 'object') return null;
  const node = value as JSONContent & { content?: unknown };
  if (node.type === 'doc') return node;
  // Comments from the API keep the doc under `content`.
  const inner = (node as { content?: unknown }).content;
  if (inner && typeof inner === 'object' && (inner as JSONContent).type === 'doc') {
    return inner as JSONContent;
  }
  return null;
}

function nodeText(node: JSONContent): string {
  if (node.type === 'text') return node.text ?? '';
  if (node.type === 'hardBreak') return '\n';
  return (node.content ?? []).map(nodeText).join('');
}

/**
 * The points and answers in a saved review, for editing it; `null` when the
 * review has no answer blocks.
 */
export function readPointAnswers(
  content: unknown
): { points: RequestedPoint[]; answers: PointAnswers } | null {
  const doc = docOf(content);
  if (!doc) return null;
  const points: RequestedPoint[] = [];
  const answers: PointAnswers = {};
  let current: number | null = null;
  const paragraphs: Record<number, string[]> = {};
  for (const node of doc.content ?? []) {
    if (node.type === 'sectionHeader') {
      const id = Number(node.attrs?.keyInsightItemId);
      current = Number.isInteger(id) && id > 0 ? id : null;
      if (current !== null) {
        points.push({
          id: current,
          label: String(node.attrs?.title ?? ''),
          question: node.attrs?.description ? String(node.attrs.description) : null,
        });
        const verdict = node.attrs?.verdict;
        answers[current] = {
          verdict: POINT_VERDICTS.some((v) => v.value === verdict)
            ? (verdict as PointVerdict)
            : null,
          note: '',
        };
        paragraphs[current] = [];
      }
      continue;
    }
    if (current !== null) paragraphs[current].push(nodeText(node).trim());
  }
  if (points.length === 0) return null;
  for (const point of points) {
    answers[point.id].note = paragraphs[point.id].filter(Boolean).join('\n\n');
  }
  return { points, answers };
}

/** The API's reason for refusing a review's answers, if that is what failed. */
export function pointAnswersError(err: unknown): string | null {
  if (!(err instanceof ApiError)) return null;
  const value = err.errors?.key_insight_answers;
  const first = Array.isArray(value) ? value[0] : value;
  return typeof first === 'string' && first ? first : null;
}
