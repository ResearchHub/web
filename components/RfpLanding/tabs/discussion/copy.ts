import type { JSONContent } from '@tiptap/core';

/** Every word of the discussion tab, so a page can give it a voice of its own. */
export interface DiscussionCopy {
  /** The tab's headline. */
  heading: string;
  /** One short line under it, or null. */
  lead: string | null;
  /** The closed box's words, and the open field's placeholder. */
  prompt: string;
  /** The field's label once open. */
  label: string;
  /**
   * A second, optional field, posted as its own paragraph after `prefix` in
   * bold (/consciousness: "How could someone test it?").
   */
  second: { label: string; placeholder: string; prefix: string } | null;
  /** Opens the box, here and on the page's other buttons: "Join the discussion". */
  start: string;
  /** Posts it: "Post". */
  action: string;
  /** The button while it posts: "Posting…". */
  posting: string;
  posted: string;
  failed: string;
  loadFailed: string;
  /** What one is called in the activity's rows: "a comment". */
  noun: string;
}

/** The plain Discussion tab's words. */
export const DISCUSSION_COPY: DiscussionCopy = {
  heading: 'Discussion',
  lead: 'Ask a question about this call, or share an idea.',
  prompt: 'Ask a question or share an idea…',
  label: 'Your comment',
  second: null,
  start: 'Join the discussion',
  action: 'Post',
  posting: 'Posting…',
  posted: 'Your comment is posted.',
  failed: 'Your comment couldn’t be posted. Please try again.',
  loadFailed: 'The discussion didn’t load.',
  noun: 'a comment',
};

const paragraphs = (text: string): string[] =>
  text
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);

/**
 * What was written as an ordinary comment: its words, then the second
 * field's paragraph after its bold prefix when there is one. Editing it later
 * uses the site's comment editor.
 */
export function discussionDoc(
  main: string,
  second: string,
  prefix: string | null
): { type: string; content: JSONContent[] } {
  const [firstSecond, ...moreSecond] = paragraphs(second);
  const plain = (text: string): JSONContent => ({
    type: 'paragraph',
    content: [{ type: 'text', text }],
  });
  return {
    type: 'doc',
    content: [
      ...paragraphs(main).map(plain),
      ...(firstSecond
        ? [
            {
              type: 'paragraph',
              content: prefix
                ? [
                    { type: 'text', marks: [{ type: 'bold' }], text: prefix },
                    { type: 'text', text: ` ${firstSecond}` },
                  ]
                : [{ type: 'text', text: firstSecond }],
            },
            ...moreSecond.map(plain),
          ]
        : []),
    ],
  };
}
