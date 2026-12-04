import type { RfpGuide } from '@/components/AIMode/rfpGuide';
import type { FundPanelCopy } from '@/components/RfpLanding/LiveRfpActions';
import { formatUsdShort } from '@/components/RfpLanding/liveRfp';
import { RAISE, TAX_LINE } from './rfp';

/**
 * The page's own words. Everything here is the funder's call, shortened; or,
 * where ResearchHub makes the case itself, the requester's material, each
 * figure with its source.
 *
 * Written 2026-12-01 from the RFP post on ResearchHub (post 33941, "BPC-157:
 * What are the benefits and risks?", from the ResearchHub Foundation). Nothing
 * in the call is left out: its "Across all three tracks" conditions and its
 * "What makes a strong proposal?" list are FAQs, and its "Can I propose a
 * different track?" answer closes the list.
 *
 * The three sources were checked against the originals on 2026-12-01: the
 * Vasireddi review (Europe PMC abstract: 35 preclinical studies and one
 * clinical study, literature to June 2024), the Chang paper (Europe PMC
 * abstract; the call dates it 2010, the year it appeared online, and the
 * journal issue is 2011) and the FDA's BPC-157 entry.
 *
 * Nothing is added to the call, and its hedges are kept. Live facts (the
 * amount, the funder, whether the call is open, the counts) are not here:
 * they come from the RFP (`rfp.ts`).
 */

/** A headline: its words, and the last word or two, which take the accent. */
export interface Headline {
  text: string;
  emphasis: string;
}

/* Names and labels ---------------------------------------------------------- */

/**
 * The call's short name: it stands alone in the bar at the bottom before
 * the RFP loads, and reads in "the … call" in the workspace's opening line.
 * A name, capitalised as one, not a question ("Knots of Existence",
 * "Consciousness research").
 */
export const CALL_NAME = 'BPC-157';

/**
 * Who the call is from, as it reads after "A request for proposals from":
 * the programme or the funder ("Knots of Existence", "the ResearchHub
 * Foundation"). The footer uses it.
 */
export const CALL_FROM = 'the ResearchHub Foundation';

/**
 * What applicants write, as the call names it ("proposal", "letter of
 * intent"), and more than one of them ("proposals", "letters"). Every
 * button, heading, count and answer uses these, and so does the workspace
 * (`documentName` in the guide below).
 */
export const DOCUMENT_NAME = 'proposal';
export const DOCUMENT_PLURAL = 'proposals';

/** The words on the page's two buttons, and their short forms for a phone's bar. */
export const APPLY_LABEL = 'Submit a proposal';
export const APPLY_SHORT = 'Apply';
export const FUND_LABEL = 'Fund the research';
export const FUND_SHORT = 'Fund';

/** What the apply button says before the RFP is live. */
export const APPLY_SOON = 'Proposals open soon.';

/** The anchor of the "How to apply" section. */
export const HOW_TO_APPLY_ID = 'how-to-apply';

/* Hero ---------------------------------------------------------------------- */

/**
 * Eight words or fewer, and one paragraph of two or three short sentences.
 *
 * On a page that states sourced figures, a sentence anywhere in this file
 * can carry its source as `[[key]]`, the `key` of an entry in `REFERENCES`;
 * the page turns it into that reference's number (`Cited` in Parts.tsx).
 */
export const HERO: Headline & { lead: string } = {
  text: 'BPC-157: what are the',
  emphasis: 'benefits and risks?',
  lead: 'Promising lab studies suggest BPC-157, a peptide, may help injured tissue heal. Which benefits hold up, and what risks come with them, is not known. This call funds independent experiments to find out.',
};

/* The row: a handful of ideas, side by side --------------------------------- */

export interface Idea {
  /** Names its icon (`IdeaIcon`). */
  id: string;
  /**
   * On a page that argues from figures: the figure itself ("46%", "$28B"),
   * shown large in place of the idea's number in the row, with its source
   * cited in `says`.
   */
  figure?: string;
  /** A plain name, three to five words. */
  name: string;
  /** One or two short sentences. */
  says: string;
  /** One labelled line under it, when every idea has the same kind of fact to give. */
  line?: string;
}

export const IDEAS_HEAD: Headline = { text: 'Promising signals. Important', emphasis: 'gaps.' };

/** The label of each idea's extra line ("In practice"); null for none. */
export const IDEA_LINE_LABEL: string | null = 'The gap';

export const IDEAS: Idea[] = [
  {
    id: 'repair',
    name: 'Promising repair findings',
    says: 'A 2025 review of 35 preclinical studies found better function, structure and strength after muscle, tendon, ligament and bone injuries.[[vasireddi]]',
    line: 'One small look-back study in people. Controlled human studies are needed.',
  },
  {
    id: 'clues',
    name: 'Clues to how it works',
    says: 'Rat tendon cells given it moved more and survived stress better, with more activity in FAK and paxillin, two proteins that steer cell movement.[[chang]]',
    line: 'No direct target is known, nor that the same repairs human injuries.',
  },
  {
    id: 'safety',
    name: 'Little evidence on safety',
    says: 'The FDA says compounded BPC-157 may risk immune reactions, and its impurities and active ingredient may be hard to characterize.[[fda]]',
    line: 'Too little is known to say whether it harms people.',
  },
];

/* The list: what the call wants, one row and one picture each --------------- */

export interface Item {
  /** Its number in the list, which names its picture (`ItemPicture`). */
  n: number;
  /** What it asks, eight words or fewer. */
  title: string;
  /** Two or three sentences: about 40 words. */
  text: string;
  /** Up to two labelled lines, about 20 words each, the same two labels on every item. */
  lines: { label: string; text: string }[];
}

export const ITEMS_HEAD: Headline = { text: 'Three research', emphasis: 'tracks.' };

/** Optional: one or two short sentences. Leave null when the headline says it. */
export const ITEMS_LEAD: string | null =
  'Broad areas of interest, not prescribed experiments. Bring your own questions, methods and study designs.';

export const ITEMS: Item[] = [
  {
    n: 1,
    title: 'Can BPC-157 improve tissue repair and recovery?',
    text: 'Whether it helps injured tissue repair, work and recover: how strong and lasting any benefit is, how it differs across tissues and injuries, and what biology explains it. How pain relief relates to structural healing matters too, as does independent confirmation of promising findings.',
    lines: [],
  },
  {
    n: 2,
    title: 'Under what conditions do benefits outweigh risks?',
    text: 'How the balance of benefit and unwanted effect may shift with exposure, duration and biological context. Can repair happen without unwanted scarring, abnormal vessel growth, immune responses or effects on other organs? These are open questions, not established harms: reassuring evidence and credible safety signals both help.',
    lines: [],
  },
  {
    n: 3,
    title: 'How do product quality and exposure matter?',
    text: 'How the preparation and behavior of BPC-157 shape its effects: identity and purity, stability and breakdown products, differences between formulations, and how much intact peptide reaches tissue, for how long. This can separate the effects of BPC-157 itself from those of impurities or formulation.',
    lines: [],
  },
];

/** The invitation that closes the list, above the apply button. */
export const ITEMS_CLOSE = {
  title: 'Or propose a different track.',
  text: 'Evidence audits, assay development, human tissue studies and other approaches are welcome when they address an important uncertainty. Say what decision your study would inform, and why it is the most informative next step.',
};

/* How to apply -------------------------------------------------------------- */

export const APPLY_HEAD: Headline = { text: 'How to', emphasis: 'apply.' };

/**
 * The parts of an application, each one thing to do ("Describe your
 * study"), not a topic ("What you would do"). Three to five.
 */
export const APPLY_PARTS = [
  {
    title: 'Describe the question',
    text: 'Which claim you are testing, why it matters, and what would change your mind.',
  },
  {
    title: 'Outline the experiment',
    text: 'Model or population, material quality checks, comparators, primary outcome, sample-size rationale, analysis.',
  },
  {
    title: 'Explain the safeguards',
    text: 'Relevant risks, ethics and regulatory requirements, conflicts of interest, data protection.',
  },
  {
    title: 'Introduce the team',
    text: 'Your experience, and the instruments, samples or data you already have.',
  },
  {
    title: 'Give a timeline and budget',
    text: 'Milestones, dependencies, an itemized budget, and a plan to share results, data and code.',
  },
] as const;

/* What happens next --------------------------------------------------------- */

export const TIMELINE_HEAD: Headline = { text: 'What happens', emphasis: 'next.' };

/**
 * From applying to a funded study, in order: four steps, each with a small
 * picture (`TimelineIcon`). No dates or durations as labels; a step's text
 * may say how long it takes.
 */
export const TIMELINE = [
  { title: 'You submit a proposal', text: 'It is posted on ResearchHub under this call.' },
  {
    title: 'It is weighed',
    text: 'On how much uncertainty it can resolve, not on which answer it favors.',
  },
  {
    title: 'Preregister, then run it',
    text: 'Confirmatory methods and analyses are registered before the work begins.',
  },
  {
    title: 'Results are shared',
    text: 'Protocols, data, code and results, whichever way they point.',
  },
] as const;

/* Applying, in the workspace ------------------------------------------------ */

/**
 * What an application should cover. The apply button hands it to the AI
 * workspace, which shows it beside the chat and opens the composer with
 * `starter`. Keep it in step with the RFP post's own text, which is what the
 * assistant reads.
 */
/** One or two sentences on what the call is after, for the top of the guide. */
export const GUIDE_SUMMARY =
  'Independent experiments to establish BPC-157’s potential benefits, how they arise, and the risks that could limit them. Positive findings, well-designed null results and evidence of harm are equally welcome.';

/**
 * What the call offers, where the page states it better than the grant's
 * own amount does. A raise's grant holds a token amount, so say the award
 * size or the goal here ("$50k–$250k awards"). Null shows the grant's amount.
 */
export const GUIDE_FUNDING_LABEL: string | null = RAISE
  ? `${formatUsdShort(RAISE.goalUsd)} goal`
  : null;

export const PROPOSAL_GUIDE: RfpGuide = {
  summary: GUIDE_SUMMARY,
  include: APPLY_PARTS.map((p) => ({ title: p.title, text: p.text })),
  length: 'short: one well-designed study is enough',
  documentName: DOCUMENT_NAME,
  ...(GUIDE_FUNDING_LABEL ? { fundingLabel: GUIDE_FUNDING_LABEL } : {}),
  starter: [
    `I’m writing a ${DOCUMENT_NAME} for the ${CALL_NAME} call.`,
    'The question: [the claim you would test, and what would change your mind]',
    'The experiment: [model or population, material checks, comparators, primary outcome]',
    'Safeguards: [risks, ethics and regulatory approvals, conflicts of interest]',
    'Team, timeline and budget: [who would do it, milestones, an itemized total]',
  ].join('\n\n'),
  pageHref: '/bpc157',
};

/* Giving -------------------------------------------------------------------- */

/** The contribute panel's words, opened by the fund button. */
export const FUND_PANEL: FundPanelCopy = {
  headerTitle: FUND_LABEL,
  successTitle: 'You put {amount} toward the research',
  successText: 'Thank you for backing independent research on BPC-157.',
  ...(TAX_LINE ? { taxLine: TAX_LINE } : {}),
};

/**
 * "Talk to us", shown before the FAQs when `TALK_TO_TEAM` in rfp.ts is set
 * (a raise): one or two sentences on who should get in touch, and the
 * button's words.
 */
export const TALK = {
  title: 'Talk to us',
  text: 'Shown only on a raise; this page is not one.',
  button: 'Book a call',
};

/* FAQs ---------------------------------------------------------------------- */

export interface Faq {
  q: string;
  /**
   * One or two sentences. Where an answer contains `APPLY_LABEL`, the page
   * makes those words do what the button does.
   */
  a: string;
}

/**
 * Eight, in this order unless the call makes one pointless: how, who, when,
 * how much, how it is judged, then the two or three questions this call
 * raises that the page has not answered.
 */
export const FAQ: Faq[] = [
  {
    q: 'How do I apply?',
    a: `Click ${APPLY_LABEL} and draft it with the AI assistant. Proposals are submitted on ResearchHub under this call.`,
  },
  {
    q: 'Is this call an endorsement of BPC-157?',
    a: 'No. It is a request for evidence: to clarify benefits, limitations and risks, not to recommend a treatment or validate a commercial product.',
  },
  {
    q: 'Are null results and replications welcome?',
    a: 'Yes. A reproducible benefit, a well-supported safety finding and a precise null result all help establish where BPC-157 may, or may not, be useful.',
  },
  {
    q: 'What makes a strong proposal?',
    a: 'A decisive question with explicit predictions, credible methods with authenticated material and proper controls, and statistics that can tell an inconclusive result from evidence against an effect. It measures harms with benefits, is preregistered and shared whatever it shows, discloses financial and supplier ties, and has a capable team and a proportionate budget.',
  },
  {
    q: 'Can a study give BPC-157 to people?',
    a: 'Only with an adequate supporting safety package, appropriate manufacturing quality, independent ethics review, the required regulatory authorization and prospective safety monitoring. The call does not invite self-experimentation or unsupervised use.',
  },
  {
    q: 'Can a study use existing human data?',
    a: 'Yes, if suitably governed: it can point to outcomes and safety signals worth testing. It must address confounding, concurrent treatments, uncertain product identity and incomplete adverse-event reporting.',
  },
  {
    q: 'Can a study use animals?',
    a: 'Where necessary, and justified. Use non-animal approaches where they can answer the question.',
  },
];

/* References ---------------------------------------------------------------- */

export interface Reference {
  /** A short name to cite it by in the words above: `[[key]]`. */
  key?: string;
  label: string;
  /** Other people's published work keeps its link. The funder's own site gets none. */
  url?: string;
}

/** Only what the page's words rest on. Leave empty and the section is not shown. */
export const REFERENCES: Reference[] = [
  {
    key: 'vasireddi',
    label:
      'Vasireddi N, et al. (2025). Emerging use of BPC-157 in orthopaedic sports medicine: a systematic review. HSS Journal.',
    url: 'https://doi.org/10.1177/15563316251355551',
  },
  {
    key: 'chang',
    label:
      'Chang CH, et al. (2011). The promoting effect of pentadecapeptide BPC 157 on tendon healing involves tendon outgrowth, cell survival, and cell migration. Journal of Applied Physiology.',
    url: 'https://doi.org/10.1152/japplphysiol.00945.2010',
  },
  {
    key: 'fda',
    label:
      'U.S. Food and Drug Administration. Certain bulk drug substances for use in compounding that may present significant safety risks: BPC-157.',
    url: 'https://www.fda.gov/drugs/human-drug-compounding/certain-bulk-drug-substances-use-compounding-may-present-significant-safety-risks',
  },
];
