import type { RfpGuide } from '@/components/AIMode/rfpGuide';
import type { FundPanelCopy } from '@/components/RfpLanding/LiveRfpActions';
import { TAX_LINE } from './rfp';

/**
 * The page's own words.
 *
 * There is no call text yet: ResearchHub is making the case itself. The
 * requester's whole brief (30 November 2026) was "We did fly connectome but
 * the Etruscan shrew is next ($200M-$300M)". Everything else here is
 * published work, each figure with its reference, read and checked against
 * the source on 30 November 2026 (the papers' abstracts and full texts on
 * Europe PMC; the Wellcome report's own page).
 *
 * Choices made for the requester, to be confirmed before an RFP is posted:
 * - the scope and the headline: the whole brain of the Etruscan shrew as the
 *   first mammal's brain mapped wire by wire;
 * - the list: the steps such a map takes, as the kinds of work a proposal
 *   could take on, with what each has been shown to need so far;
 * - that a proposal may take on one step or the whole map (`ITEMS_LEAD`);
 * - the parts of an application, its length and the steps after applying,
 *   which are the format's defaults: no call has set them;
 * - "$200 million to $300 million" is the requester's estimate, stated once,
 *   in a FAQ, as an estimate;
 * - "No mammal's has been" rests on the sources below and on a search on the
 *   same day that found no whole mammal brain mapped at this level.
 *
 * Nothing is added to the sources, and their hedges are kept. Live facts
 * (the amount, the funder, whether the call is open, the counts) are not
 * here: they come from the RFP (`rfp.ts`).
 */

/** A headline: its words, and the last word or two, which take the accent. */
export interface Headline {
  text: string;
  emphasis: string;
}

/* Names and labels ---------------------------------------------------------- */

/** The call's short name, as it reads in "the … call". */
export const CALL_NAME = 'Shrew Connectome';

/** Who the call is from, as it reads after "A request for proposals from". */
export const CALL_FROM = 'the ResearchHub Foundation';

/** What applicants write, and more than one of them. */
export const DOCUMENT_NAME = 'proposal';
export const DOCUMENT_PLURAL = 'proposals';

/** The words on the page's two buttons, and their short forms for a phone's bar. */
export const APPLY_LABEL = 'Submit a proposal';
export const APPLY_SHORT = 'Apply';
export const FUND_LABEL = 'Fund the map';
export const FUND_SHORT = 'Fund';

/** What the apply button says before the RFP is live. */
export const APPLY_SOON = 'Proposals open soon.';

/** The anchor of the "How to apply" section. */
export const HOW_TO_APPLY_ID = 'how-to-apply';

/* Hero ---------------------------------------------------------------------- */

/**
 * A sentence anywhere in this file can carry its source as `[[key]]`, the
 * `key` of an entry in `REFERENCES`; the page turns it into that
 * reference's number (`Cited` in Parts.tsx).
 */
export const HERO: Headline & { lead: string } = {
  text: 'Map every wire of a mammal’s',
  emphasis: 'brain.',
  lead: 'In 2024 a fruit fly’s whole brain was mapped: every nerve cell and some 50 million connections[[fly]]. No mammal’s has been. This call funds the next step: the Etruscan shrew, the smallest mammal[[synapses]].',
};

/* The row: the brains mapped so far ----------------------------------------- */

export interface Idea {
  /** Names its icon (`IdeaIcon`). */
  id: string;
  /** The figure the idea rests on, shown large in place of its number. */
  figure?: string;
  /** A plain name, three to five words. */
  name: string;
  /** One or two short sentences. */
  says: string;
  /** One labelled line under it, when every idea has the same kind of fact to give. */
  line?: string;
}

export const IDEAS_HEAD: Headline = {
  text: 'No mammal’s brain has been mapped',
  emphasis: 'whole.',
};

/** The label of each idea's extra line; null for none. */
export const IDEA_LINE_LABEL: string | null = null;

export const IDEAS: Idea[] = [
  {
    id: 'worm',
    figure: '302',
    name: 'A roundworm',
    says: 'Its 302 nerve cells were the first nervous system mapped whole, from electron micrographs of thin slices, in 1986[[worm]].',
  },
  {
    id: 'fly',
    figure: '139,255',
    name: 'A fruit fly',
    says: 'Every nerve cell of an adult brain, in 2024. Checking the tracing by hand took about 33 person-years[[fly]].',
  },
  {
    id: 'cube',
    figure: '1 mm³',
    name: 'A speck of mouse cortex',
    says: 'A cubic millimetre of a mouse’s visual cortex, mapped in 2025: more than 200,000 cells and half a billion connections[[cube]].',
  },
  {
    id: 'shrew',
    figure: '80 mm³',
    name: 'The Etruscan shrew',
    says: 'Its whole brain. A mouse’s is 450. By one estimate, imaging it would take about three months, against a year and a half[[next]].',
  },
];

/* The list: what the map takes, one row and one picture each ---------------- */

export interface Item {
  /** Its number in the list, which names its picture (`ItemPicture`). */
  n: number;
  /** What it asks, eight words or fewer. */
  title: string;
  /** Two or three sentences: about 40 words. */
  text: string;
  /** Up to two labelled lines, the same labels on every item. */
  lines: { label: string; text: string }[];
}

export const ITEMS_HEAD: Headline = { text: 'What mapping a brain', emphasis: 'takes.' };

export const ITEMS_LEAD: string | null = 'A proposal can take on one step or the whole map.';

const SO_FAR = 'So far';

export const ITEMS: Item[] = [
  {
    n: 1,
    title: 'Stain a whole brain evenly',
    text: 'An electron microscope sees only what heavy metal has stained. The stain has to reach every membrane, to the middle of the brain, without cracking it.',
    lines: [
      {
        label: SO_FAR,
        text: 'Whole shrew and mouse brains have been stained this way and shown intact by X-ray[[next]].',
      },
    ],
  },
  {
    n: 2,
    title: 'Cut it without losing a slice',
    text: 'The brain is cut into slices tens of nanometres thick, each caught and kept in order. Losing several in a row can be catastrophic.',
    lines: [
      {
        label: SO_FAR,
        text: 'One cubic millimetre of mouse cortex took 27,972 slices, cut over twelve days with people watching around the clock[[cube]].',
      },
    ],
  },
  {
    n: 3,
    title: 'Photograph every slice',
    text: 'Each slice is imaged in an electron microscope, finely enough to show single connections between cells.',
    lines: [
      {
        label: SO_FAR,
        text: 'The cubic millimetre took five microscopes about six months and two petabytes[[cube]]. A shrew’s brain might need ten petabytes[[next]].',
      },
    ],
  },
  {
    n: 4,
    title: 'Trace every cell by machine',
    text: 'Software lines the pictures up into one block, then follows each cell through it, branch by branch.',
    lines: [
      {
        label: SO_FAR,
        text: 'For the fly, software traced all the neurons before people checked them[[fly]].',
      },
    ],
  },
  {
    n: 5,
    title: 'Find every connection',
    text: 'Where two cells meet at a synapse, the map records which one signals to which.',
    lines: [
      {
        label: SO_FAR,
        text: 'Software found about 50 million in the fly[[fly]] and half a billion in the cubic millimetre of mouse cortex[[cube]].',
      },
    ],
  },
  {
    n: 6,
    title: 'Check the machine’s work',
    text: 'The automatic tracing makes errors, and today people fix them by hand. For a mammal’s brain this is the costliest step, and it has to shrink.',
    lines: [
      {
        label: SO_FAR,
        text: 'The fly took about 33 person-years[[fly]]. A mouse brain might take about 100,000 today[[mouse]].',
      },
    ],
  },
  {
    n: 7,
    title: 'Open the map to everyone',
    text: 'The finished map, and the tools to read it, are released for anyone to browse, download and correct.',
    lines: [
      {
        label: SO_FAR,
        text: 'The fly’s map and the mouse cortex’s are both open to all[[fly]][[cube]].',
      },
    ],
  },
];

/** The invitation that closes the list, above the apply button. */
export const ITEMS_CLOSE = {
  title: 'Or propose another way.',
  text: 'A faster microscope, a way to skip a step, or a part of the work not listed here.',
};

/* How to apply -------------------------------------------------------------- */

export const APPLY_HEAD: Headline = { text: 'How to', emphasis: 'apply.' };

/** One or two short sentences on what is asked for and how long it is. */
export const APPLY_LEAD =
  'Send a short proposal: what you would do, who would do it, and what it would cost.';

/** How long, for the mark on the sheet. The format's default: no call has set it. */
export const APPLY_LENGTH = '2 pages';

/** The parts of an application, each one thing to do. */
export const APPLY_PARTS = [
  {
    title: 'Say which step you would take on',
    text: 'One step of the map, several, or the whole brain.',
  },
  {
    title: 'Describe your method',
    text: 'What you would build or run, and what has already been shown to work.',
  },
  {
    title: 'Introduce your team',
    text: 'Who would do it, and the microscopes, software and animals you already have.',
  },
  {
    title: 'Give a timeline and cost',
    text: 'Rough stages, how long each takes, and a total.',
  },
] as const;

/* What happens next --------------------------------------------------------- */

export const TIMELINE_HEAD: Headline = { text: 'What happens', emphasis: 'next.' };

/** From applying to funded work, in order: four steps, each with a small picture. */
export const TIMELINE = [
  {
    title: 'You submit',
    text: 'Your proposal is posted on ResearchHub, where anyone can read it.',
  },
  { title: 'It is reviewed', text: 'Other researchers can review it and comment in the open.' },
  { title: 'A decision', text: 'The call’s funders choose which proposals to back.' },
  { title: 'The map begins', text: 'Funded teams post their progress as the work goes on.' },
] as const;

/* Applying, in the workspace ------------------------------------------------ */

/** One or two sentences on what the call is after, for the top of the guide. */
export const GUIDE_SUMMARY =
  'This call funds work toward the first wiring diagram of a whole mammal’s brain, the Etruscan shrew’s. A proposal can take on one step of the map or all of it.';

/** What the call offers, where the page states it better than the grant's own amount does. */
export const GUIDE_FUNDING_LABEL: string | null = null;

export const PROPOSAL_GUIDE: RfpGuide = {
  summary: GUIDE_SUMMARY,
  include: APPLY_PARTS.map((p) => ({ title: p.title, text: p.text })),
  length: 'about 2 pages',
  documentName: DOCUMENT_NAME,
  ...(GUIDE_FUNDING_LABEL ? { fundingLabel: GUIDE_FUNDING_LABEL } : {}),
  starter: [
    `I’m writing a ${DOCUMENT_NAME} for the ${CALL_NAME} call.`,
    'The step I would take on: [staining, cutting, imaging, tracing, connections, checking, release, or the whole map]',
    'My method: [what you would build or run, and what has already been shown to work]',
    'My team: [who would do it, and what you already have]',
    'Timeline and cost: [rough stages and a total]',
  ].join('\n\n'),
  pageHref: '/connectome',
};

/* Giving -------------------------------------------------------------------- */

/** The contribute panel's words, opened by the fund button. */
export const FUND_PANEL: FundPanelCopy = {
  headerTitle: FUND_LABEL,
  successTitle: 'You put {amount} toward the map',
  successText: 'Thank you for backing the work under this call.',
  ...(TAX_LINE ? { taxLine: TAX_LINE } : {}),
};

/** "Talk to us", shown only on a page that raises toward a goal. This one does not. */
export const TALK = {
  title: 'Talk to us',
  text: '',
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
 * Only questions the sources or the requester answer. Who may apply, a
 * deadline and how decisions are made wait for the call itself.
 */
export const FAQ: Faq[] = [
  {
    q: 'How do I apply?',
    a: `Click ${APPLY_LABEL} and draft it with the AI assistant. Proposals are posted publicly on ResearchHub.`,
  },
  {
    q: 'What is a connectome?',
    a: 'A wiring diagram of a brain: every nerve cell, and which cells each one connects to.',
  },
  {
    q: 'Why the shrew, and not the mouse?',
    a: 'Its brain is about 80 cubic millimetres against a mouse’s 450[[next]]. A whole mouse brain is a goal on a 10 to 15 year timeline[[mouse]].',
  },
  {
    q: 'Has any part of a mammal’s brain been mapped?',
    a: 'Yes, in pieces. A cubic millimetre of a mouse’s visual cortex was mapped in 2025[[cube]]; a mouse’s whole brain is about 450[[next]].',
  },
  {
    q: 'What will the whole map cost?',
    a: 'It is expected to cost $200 million to $300 million. That is an early estimate.',
  },
  {
    q: 'Why map a brain at all?',
    a: 'A wiring diagram can suggest how a circuit works. In the fly, tracing paths from light-sensing cells to the nerves that drive movement pointed to possible mechanisms[[fly]].',
  },
  {
    q: 'What does such a map leave out?',
    a: 'The fly’s map has chemical connections only. Electrical ones could not be identified, and await sharper images[[fly]].',
  },
];

/* References ---------------------------------------------------------------- */

export interface Reference {
  /** A short name to cite it by in the words above: `[[key]]`. */
  key?: string;
  label: string;
  /** Other people's published work keeps its link. */
  url?: string;
}

/** Only what the page's words rest on. Each was read on 30 November 2026. */
export const REFERENCES: Reference[] = [
  {
    key: 'fly',
    label:
      'Dorkenwald et al., “Neuronal wiring diagram of an adult brain”, Nature 634, 124–138, 2024',
    url: 'https://doi.org/10.1038/s41586-024-07558-y',
  },
  {
    key: 'synapses',
    label:
      'Alonso-Nanclares et al., “Cortical synapses of the world’s smallest mammal: an FIB/SEM study in the Etruscan shrew”, Journal of Comparative Neurology 531, 390–414, 2023',
    url: 'https://doi.org/10.1002/cne.25432',
  },
  {
    key: 'worm',
    label:
      'White, Southgate, Thomson and Brenner, “The structure of the nervous system of the nematode Caenorhabditis elegans”, Philosophical Transactions of the Royal Society B 314, 1–340, 1986',
    url: 'https://doi.org/10.1098/rstb.1986.0056',
  },
  {
    key: 'cube',
    label:
      'The MICrONS Consortium, “Functional connectomics spanning multiple areas of mouse visual cortex”, Nature 640, 435–447, 2025',
    url: 'https://doi.org/10.1038/s41586-025-08790-w',
  },
  {
    key: 'next',
    label:
      'Mikula, “Progress towards mammalian whole-brain cellular connectomics”, Frontiers in Neuroanatomy 10, 62, 2016',
    url: 'https://doi.org/10.3389/fnana.2016.00062',
  },
  {
    key: 'mouse',
    label:
      'Wellcome, “Scaling up connectomics: the road to a whole mouse brain connectome”, report, June 2023',
    url: 'https://wellcome.org/insights/reports/scaling-connectomics',
  },
];
