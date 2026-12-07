import { Fragment, type ReactNode } from 'react';

/** The id of the proposals section under the hero (`RfpProposals`). */
export const PROPOSALS_ANCHOR = 'proposals';

/**
 * "2 proposals" in the hero box, as a link down to the proposals section
 * under the hero. It inherits the box's colour and is underlined so it reads
 * as something to click.
 */
export function ProposalCount({ count, one, many }: { count: number; one: string; many: string }) {
  return (
    <a
      href={`#${PROPOSALS_ANCHOR}`}
      className="underline decoration-dotted underline-offset-[3px] transition-colors hover:decoration-solid"
    >
      {count} {count === 1 ? one : many}
    </a>
  );
}

/** The parts that are not empty, joined with " · "; null when none is left. */
export function joinCounts(parts: (ReactNode | false | null | undefined)[]): ReactNode {
  const kept = parts.filter(Boolean);
  if (kept.length === 0) return null;
  return kept.map((part, i) => (
    <Fragment key={i}>
      {i > 0 && ' · '}
      {part}
    </Fragment>
  ));
}
