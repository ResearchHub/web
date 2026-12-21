/** The "(Stage 1 Registered Report)" every registered report's title ends with. */
const STAGE_SUFFIX = /\s*\((Stage\s*\d+)\s+Registered\s+Report\)\s*$/i;

/**
 * A registered report's title without its stage suffix, and the stage it
 * named ("Stage 1"), if any.
 */
export function splitReportStage(title: string): { title: string; stage?: string } {
  const stage = title.match(STAGE_SUFFIX)?.[1];
  return { title: title.replace(STAGE_SUFFIX, ''), stage };
}
