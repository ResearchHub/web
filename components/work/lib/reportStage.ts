/** The "(Stage 1 Registered Report)" every registered report's title ends with. */
const STAGE_SUFFIX = /\((Stage\s*\d+)\s+Registered\s+Report\)$/i;

/**
 * A registered report's title without its stage suffix, and the stage it
 * named ("Stage 1"), if any.
 */
export function splitReportStage(title: string): { title: string; stage?: string } {
  const text = title.trimEnd();
  const match = STAGE_SUFFIX.exec(text);
  if (!match) return { title };
  return { title: text.slice(0, match.index).trimEnd(), stage: match[1] };
}
