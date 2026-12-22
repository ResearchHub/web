import type { PioneersSummary } from '../PioneersCard';
import { FeedEntry, FeedPaperContent, RawApiFeedEntry, transformFeedEntry } from '@/types/feed';
import rawPioneersEntries from './pioneersFeedEntries.json';

/**
 * The Pioneers page lists everything published under the previous journal format.
 * That catalog is closed, so the entries are a frozen snapshot of `/api/journal_feed`
 * (`journal_status=IN_JOURNAL`) rather than a live request.
 */
export function buildPioneersFeedEntries(): FeedEntry[] {
  return (rawPioneersEntries as unknown as RawApiFeedEntry[])
    .map((entry) => {
      try {
        return transformFeedEntry(entry);
      } catch (error) {
        console.error('Error transforming pioneers feed entry:', error);
        return null;
      }
    })
    .filter((entry): entry is FeedEntry => !!entry);
}

/** What the journal's page says of The Pioneers: how many papers, from which years, and a few authors with a photo. */
export function summarizePioneers(): PioneersSummary {
  const entries = buildPioneersFeedEntries();
  const years = entries.map((entry) => new Date(entry.timestamp).getUTCFullYear());
  const [first, last] = [Math.min(...years), Math.max(...years)];
  const authors = entries
    .flatMap((entry) => (entry.content as FeedPaperContent).authors)
    .filter((author) => author.profileImage)
    .slice(0, 3)
    .map(({ id, fullName, profileImage }) => ({
      src: profileImage,
      alt: fullName,
      authorId: id,
    }));

  return {
    papers: entries.length,
    years: first === last ? `${first}` : `${first}–${last}`,
    authors,
  };
}
