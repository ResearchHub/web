/** A talk's length, to the minute, e.g. 34 min. */
export function formatTalkLength(seconds: number): string {
  return `${Math.round(seconds / 60)} min`;
}
