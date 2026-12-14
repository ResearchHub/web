import type { JSONContent } from '@tiptap/core';

const paragraphs = (text: string): string[] =>
  text
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);

/**
 * A theory as an ordinary comment: its words, then a paragraph on how to
 * test it when there is one. Editing it later uses the site's comment editor.
 */
export function theoryDoc(theory: string, test: string): { type: string; content: JSONContent[] } {
  const [firstTest, ...moreTest] = paragraphs(test);
  const plain = (text: string): JSONContent => ({
    type: 'paragraph',
    content: [{ type: 'text', text }],
  });
  return {
    type: 'doc',
    content: [
      ...paragraphs(theory).map(plain),
      ...(firstTest
        ? [
            {
              type: 'paragraph',
              content: [
                { type: 'text', marks: [{ type: 'bold' }], text: 'How to test it:' },
                { type: 'text', text: ` ${firstTest}` },
              ],
            },
            ...moreTest.map(plain),
          ]
        : []),
    ],
  };
}
