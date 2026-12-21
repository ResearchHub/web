import { blockText } from '@/components/Activity/lib/activityDisplay.utils';
import { parseContent } from '@/components/Comment/lib/commentContentUtils';
import { extractDocEmbeds } from '@/components/Comment/lib/embedDoc';
import type { TipTapNode } from '@/components/Comment/lib/types';
import type { Comment } from '@/types/comment';
import type { DetectedUrl } from '@/utils/url';

/** What an update's card shows of it. */
export interface UpdatePreview {
  /** The heading or bold line it opens with, when more follows. */
  title?: string;
  /** The rest, a line to each paragraph. */
  text: string;
  /** Its first picture. */
  image?: string;
  /** Its first YouTube video, when it has no picture: YouTube's own still needs no request to us. */
  video?: DetectedUrl;
}

const MAX_TITLE_LENGTH = 100;

const MONTH = '(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\\.?';
/** A first line that only labels and dates the update, "Update_4 on August 7th, 2026": the card has the date. */
const DATE_LABEL = new RegExp(
  `^(?:project |progress )?update[\\s_#:–—-]*\\d*[\\s:–—-]*(?:on )?${MONTH}\\s+\\d{1,2}(?:st|nd|rd|th)?,?\\s+\\d{4}\\W*$`,
  'i'
);

/** A web address, its site captured. */
const ADDRESS = /https?:\/\/(?:www\.)?([^\s/?#<>"'`)]+)[^\s<>"'`)]*/gi;

/** A tag of HTML that was pasted as text, such as an embed code. */
const HTML_TAG = /<\/?[a-z][^<>]*>/gi;

/** The words and their line breaks, without pasted HTML and with each address cut to its site. */
const clean = (text: string) =>
  text
    .replace(HTML_TAG, ' ')
    .replace(ADDRESS, '$1')
    .replace(/[^\S\n]+/g, ' ')
    .replace(/\s*\n\s*/g, '\n')
    .trim();

function firstImage(nodes: TipTapNode[]): string | undefined {
  for (const node of nodes) {
    if (node.type === 'image' && node.attrs?.src) return node.attrs.src;
    const nested = node.content && firstImage(node.content);
    if (nested) return nested;
  }
  return undefined;
}

/** A heading, or a line that is bold from end to end. */
function isTitle(block: TipTapNode): boolean {
  if (block.type === 'heading') return true;
  const words = block.content?.filter((node) => node.text?.trim()) ?? [];
  return words.length > 0 && words.every((node) => node.marks?.some((m) => m.type === 'bold'));
}

export function getUpdatePreview({ content, contentFormat }: Comment): UpdatePreview {
  const parsed = parseContent(content, contentFormat);
  // Updates from before the current editor keep their text in Quill's format.
  if (Array.isArray(parsed?.ops)) {
    const words = parsed.ops.map((op: { insert?: unknown }) =>
      typeof op.insert === 'string' ? op.insert : ''
    );
    return { text: clean(words.join('')) };
  }

  const nodes: TipTapNode[] = Array.isArray(parsed?.content) ? parsed.content : [];
  const image = firstImage(nodes);
  const video = image
    ? undefined
    : extractDocEmbeds(parsed).find((embed) => embed.kind === 'youtube' && embed.videoId);

  const blocks = nodes
    .map((node) => ({ node, text: clean(blockText(node)) }))
    .filter(({ text }) => text);
  if (blocks.length > 1 && DATE_LABEL.test(blocks[0].text)) blocks.shift();
  const hasTitle =
    blocks.length > 1 && blocks[0].text.length <= MAX_TITLE_LENGTH && isTitle(blocks[0].node);
  const title = hasTitle ? blocks.shift()?.text : undefined;

  return { title, text: blocks.map(({ text }) => text).join('\n'), image, video };
}
