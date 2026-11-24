/** Ways the homepage could show proposals, to compare before picking one. */
export const PROPOSAL_REVEALS = {
  none: 'None',
  tabs: 'Tabs',
  nested: 'In each RFP',
  below: 'Below RFPs',
  aside: 'Beside',
} as const;

export type ProposalReveal = keyof typeof PROPOSAL_REVEALS;

export const isProposalReveal = (value: string | undefined): value is ProposalReveal =>
  value !== undefined && Object.hasOwn(PROPOSAL_REVEALS, value);
