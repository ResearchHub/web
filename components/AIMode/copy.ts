import type { FundingIntent } from '@/components/Funding/fundingDirection';

/**
 * User-facing copy for the workspace, in one place so the new-draft wording
 * can change without touching components.
 */

/**
 * What the new-draft screen is called, in the app's top bar: named for what
 * it will produce, not for the chat. `documentName` is what the picked RFP
 * asks for when that is not a proposal (its guide's `documentName`).
 */
export const newDraftTitle = (intent: FundingIntent, documentName?: string): string =>
  intent === 'fund' ? 'New RFP' : `New ${documentName ?? 'proposal'}`;

/** A new draft's title until the assistant (or the user) names it. */
export const untitledDraftTitle = (intent: FundingIntent): string =>
  intent === 'fund' ? 'Untitled RFP' : 'Untitled proposal';

/** The heading of the new-draft screen. */
export const AI_MODE_GREETING = 'Let’s get started';

/** The line under the greeting and what the composer asks for, per side of the money. */
export const INTENT_COPY: Record<FundingIntent, { tagline: string; placeholder: string }> = {
  fund: {
    tagline: 'The fastest way to fund science.',
    placeholder: 'Describe the research you want to fund…',
  },
  need_funding: {
    tagline: 'Turn your proposal into funded science.',
    placeholder: 'Describe the research you need funding for…',
  },
};

/** The line under the greeting; a researcher's names what the picked RFP asks for. */
export const startTagline = (intent: FundingIntent, documentName?: string): string =>
  intent === 'need_funding' && documentName
    ? `Turn your ${documentName} into funded science.`
    : INTENT_COPY[intent].tagline;

/**
 * Examples under a new RFP's composer, to show a funder what the assistant
 * can do. The label is what the pill reads; clicking it sends the message as
 * the user's first, so the chat shows exactly what was asked. No amounts: the
 * assistant asks about the budget itself.
 */
export const RFP_START_PRESETS: readonly { readonly label: string; readonly message: string }[] = [
  {
    label: 'Fund a cure for cancer',
    message:
      'I want to fund research toward a cure for cancer. Help me write an RFP that will reach the labs doing the most promising work.',
  },
  {
    label: 'Fund novel longevity research',
    message:
      'I want to fund novel research on the biology of aging that could lead to longer, healthier lives. Help me write an RFP for it.',
  },
  {
    label: 'Back new Alzheimer’s treatments',
    message:
      'I want to back research into new ways to prevent or treat Alzheimer’s disease. Help me write an RFP for it.',
  },
  {
    label: 'Support rare disease research',
    message:
      'I want to support research on a rare disease that few others fund. Help me write an RFP that will reach the right labs.',
  },
  {
    label: 'Advance mental health care',
    message:
      'I want to fund research that could lead to better treatments for depression and anxiety. Help me write an RFP for it.',
  },
];

/**
 * Opens the chat a new RFP's first message started, under that message.
 * `beside`: the draft will show on the right; `alone`: the chat has the
 * screen to itself, so the questions follow in the chat.
 */
export const RFP_OPENING_NOTE = {
  beside:
    'I’m turning this into a request for proposals (RFP): a page that asks scientists how they’d answer it. The draft will appear on the right.',
  alone:
    'I’m turning this into a request for proposals (RFP): a page that asks scientists how they’d answer it.',
} as const;

/** The same, for a new proposal's first message. */
export const PROPOSAL_OPENING_NOTE = {
  beside:
    'I’m turning this into a research proposal: the plan funders read before they back it. The draft will appear on the right.',
  alone: 'I’m turning this into a research proposal: the plan funders read before they back it.',
} as const;

/** Under the sign-in form, for a visitor whose words wait to be drafted. */
export const SIGN_IN_TO_DRAFT =
  'Your question is saved. We’ll start the draft as soon as you’re in.';

/**
 * Asked while a new RFP's or proposal's first version is drafted: the
 * Details only the person knows, which the assistant would otherwise leave
 * empty or guess. `short` names the answer once there is one.
 */
export const FIRST_DRAFT_QUESTION_COPY = {
  amount: { ask: 'How much could you put toward this?', short: 'Amount' },
  from: { ask: 'Who is it from?', short: 'From' },
  contact: { ask: 'Who should scientists contact?', short: 'Contact' },
  visibility: { ask: 'Who can see the proposals?', short: 'Proposals' },
  goal: { ask: 'How much are you raising?', short: 'Funding goal' },
  coauthors: { ask: 'Who else is on this proposal?', short: 'Co-authors' },
  access: { ask: 'Who can see this proposal?', short: 'Visibility' },
} as const;

/** Offered for an RFP's amount, in whole US dollars. */
export const FIRST_DRAFT_AMOUNTS = [1000, 5000, 25000] as const;

/** Offered for a proposal's funding goal, in whole US dollars. */
export const FIRST_DRAFT_GOALS = [10000, 25000, 50000] as const;
