/** A selection in the message box; `start` and `end` are equal for a plain caret. */
interface Selection {
  readonly start: number;
  readonly end: number;
}

/**
 * `value` with `spoken` in place of the selection, spaced from the words
 * around it and cut to fit `maxLength`, and where the caret goes after it.
 */
export function insertSpokenText(
  value: string,
  spoken: string,
  { start, end }: Selection,
  maxLength: number
): { value: string; caret: number } {
  const before = value.slice(0, start);
  const after = value.slice(end);
  const lead = /\S$/.test(before) ? ' ' : '';
  // Punctuation after the caret stays against the last spoken word.
  const trail = /^[^\s.,;:!?)\]]/.test(after) ? ' ' : '';
  const room = Math.max(0, maxLength - before.length - after.length);
  const inserted = `${lead}${spoken}${trail}`.slice(0, room);
  const caret = before.length + Math.min(inserted.length, lead.length + spoken.length);
  return { value: before + inserted + after, caret };
}
