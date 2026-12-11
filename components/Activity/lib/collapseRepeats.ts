import { getActivityHeaderMessage } from './activityDisplay.utils';
import { getActivityWork } from './activityWork.utils';
import { resolveWorkKey } from './activityGrouping.utils';
import { getActivityAmounts, hasActivityAmount } from './activityAmounts.utils';
import type { FeedEntry } from '@/types/feed';

export interface CollapsedActivityEntry {
  /** The newest of the run. */
  entry: FeedEntry;
  count: number;
}

/**
 * Entries with the same key read the same apart from their time: one person, one
 * action, one work. An entry with money has none, since each amount is its own news.
 */
function getRepeatKey(entry: FeedEntry): string | null {
  if (hasActivityAmount(getActivityAmounts(entry))) return null;

  const work = getActivityWork(entry);
  const { actor, verb, target } = getActivityHeaderMessage(entry);
  // Unresolved profiles share id 0, so they are never treated as the same person.
  if (!work || !actor.id) return null;

  return [actor.id, verb, target?.author.id ?? '', resolveWorkKey(work)].join('|');
}

/** Folds back-to-back repeats into their newest entry, counting how many there were. */
export function collapseRepeats(entries: FeedEntry[]): CollapsedActivityEntry[] {
  const rows: CollapsedActivityEntry[] = [];
  let previousKey: string | null = null;

  for (const entry of entries) {
    const key = getRepeatKey(entry);
    const previous = rows.at(-1);
    if (previous && key !== null && key === previousKey) {
      previous.count += 1;
    } else {
      rows.push({ entry, count: 1 });
    }
    previousKey = key;
  }

  return rows;
}
