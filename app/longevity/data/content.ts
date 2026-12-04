import type { RfpGuide } from '@/components/AIMode/rfpGuide';
import type { FundPanelCopy } from '@/components/RfpLanding/LiveRfpActions';
import { TAX_LINE } from './rfp';

/**
 * The page's own words.
 *
 * There is no call text for this page yet. The request (30 November 2026)
 * was two words, "Longevity/transhumanism", for an RFP that does not exist.
 * So this is a page where ResearchHub makes the case itself, and these
 * choices were the builder's, for the requester to confirm or change:
 *
 * - The scope: research that could extend healthy human life past today's
 *   limits. Trials of old, off-patent drugs are left to the sibling page
 *   (/generics); this page takes the bolder directions.
 * - The headline, the four figures in the row and the seven directions in
 *   the list. Each direction was picked because it has one published result
 *   to build on.
 * - "How to apply", the timeline and the FAQs. They are a DRAFT written from
 *   how ResearchHub's other calls run (/consciousness, /knots), not from
 *   terms anyone has set for this call. Who may apply, award sizes and the
 *   deadline are left out because nobody has said what they are.
 *
 * Every figure carries its source (`REFERENCES`). Each was checked on
 * 30 November 2026 against the paper's own abstract on PubMed, or, for Our
 * World in Data, against the page itself. The length of Jeanne Calment's
 * life was checked against Guinness World Records. Where an abstract gives
 * no number (how much longer the mice lived in `baker`, `ocampo` and
 * `molerat`), the page gives none either.
 *
 * Live facts (the amount, the funder, whether the call is open, the counts)
 * are not here: they come from the RFP (`rfp.ts`).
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
 */
export const CALL_NAME = 'Longevity';

/**
 * Who the call is from, as it reads after "A request for proposals from" in
 * the footer.
 *
 * TODO(launch): no funder is named yet. Set this to the funder or programme
 * once the RFP exists.
 */
export const CALL_FROM = 'the ResearchHub Foundation';

/**
 * What applicants write, and more than one of them. Every button, heading,
 * count and answer uses these, and so does the workspace (`documentName` in
 * the guide below).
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
 * A sentence anywhere in this file can carry its source as `[[key]]`, the
 * `key` of an entry in `REFERENCES`; the page turns it into that
 * reference's number (`Cited` in Parts.tsx).
 */
export const HERO: Headline & { lead: string } = {
  text: 'How long could a human',
  emphasis: 'live?',
  lead: 'The average life is more than twice as long as in 1900.[[owid]] The longest on record ended in 1997, and no one has passed it.[[calment]] This call funds research into whether that limit can move.',
};

/* The row: where the limit stands, in four figures --------------------------- */

export interface Idea {
  /** Names its icon (`IdeaIcon`). */
  id: string;
  /** The figure itself, shown large in place of the idea's number in the row. */
  figure?: string;
  /** A plain name, three to five words. */
  name: string;
  /** One or two short sentences. */
  says: string;
  /** One labelled line under it, when every idea has the same kind of fact to give. */
  line?: string;
}

export const IDEAS_HEAD: Headline = {
  text: 'We live longer. The limit has not',
  emphasis: 'moved.',
};

/** The label of each idea's extra line; null for none. */
export const IDEA_LINE_LABEL: string | null = null;

export const IDEAS: Idea[] = [
  {
    id: 'record',
    figure: '122',
    name: 'The longest life on record',
    says: 'Jeanne Calment of France died in 1997, aged 122 years and 164 days. No verified life has been longer.[[calment]]',
  },
  {
    id: 'doubled',
    figure: '2×',
    name: 'The average life has doubled',
    says: 'A newborn in 1900 could expect 32 years. By 2021 the world average was 71.[[owid]]',
  },
  {
    id: 'gap',
    figure: '9.6',
    name: 'Years lost to poor health',
    says: 'Worldwide, the gap between how long people live and how long they live in good health is 9.6 years, and it has widened over two decades.[[gap]]',
  },
  {
    id: 'ceiling',
    figure: '105',
    name: 'Is there a ceiling?',
    says: 'In Italy, the yearly risk of dying stopped rising after age 105.[[barbi]] Yet the age of the world’s oldest person has not risen since the 1990s.[[dong]] Scientists disagree.',
  },
];

/* The list: seven directions, one row and one picture each ------------------- */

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

export const ITEMS_HEAD: Headline = { text: 'Seven ways the limit might', emphasis: 'move.' };

export const ITEMS_LEAD: string | null =
  'We are looking for scientists to propose studies. Each direction has one result to build on, and a question nobody has answered.';

/** The two labels every item carries. */
const SO_FAR = 'So far';
const STILL_OPEN = 'Still open';

export const ITEMS: Item[] = [
  {
    n: 1,
    title: 'Measure how old a body really is',
    text: 'A treatment for ageing cannot be tested by waiting decades to see who dies. A study could build or test a measure that shows, within months, whether a body is ageing more slowly.',
    lines: [
      {
        label: SO_FAR,
        text: 'A clock read from chemical marks at 353 sites on DNA estimates age across most human tissues.[[horvath]]',
      },
      {
        label: STILL_OPEN,
        text: 'Whether turning such a clock back means a person will live longer, or stay well longer.',
      },
    ],
  },
  {
    n: 2,
    title: 'Clear out worn-out cells',
    text: 'With age, some cells stop dividing but do not die, and they build up in tissue. A study could test ways to remove them, or find which of them do harm.',
    lines: [
      {
        label: SO_FAR,
        text: 'Mice whose worn-out cells were cleared from mid-life lived longer, and their kidneys, hearts and fat aged more slowly.[[baker]]',
      },
      {
        label: STILL_OPEN,
        text: 'Whether the same holds in people, where these cells also help wounds heal.',
      },
    ],
  },
  {
    n: 3,
    title: 'Reset a cell to a younger state',
    text: 'Four genes can turn an adult cell back into a stem cell. Switched on briefly, they seem to make old cells act younger without erasing what they are. A study could test how far that goes.',
    lines: [
      {
        label: SO_FAR,
        text: 'Mice that age early lived longer after brief pulses of the four genes.[[ocampo]] In one company’s study, very old mice given three of them lived longer and grew less frail.[[macip]]',
      },
      {
        label: STILL_OPEN,
        text: 'Whether it can be made safe in people, and which tissues respond.',
      },
    ],
  },
  {
    n: 4,
    title: 'Replace an organ that has failed',
    text: 'An organ can wear out long before the rest of the body, and there are too few donors. A study could work on organs from gene-edited pigs, or on growing and repairing human ones.',
    lines: [
      {
        label: SO_FAR,
        text: 'A man of 62 received a kidney from a gene-edited pig and came off dialysis. He died of heart disease on day 52, with no sign of rejection.[[kawai]]',
      },
      {
        label: STILL_OPEN,
        text: 'How long such an organ can last, and what it takes to keep the body from rejecting it.',
      },
    ],
  },
  {
    n: 5,
    title: 'Store an organ, then bring it back',
    text: 'Organs cannot yet be banked. Cooled fast enough, one turns to glass without forming ice; warmed too slowly or unevenly, it crystallises or cracks. A study could scale this from small organs to large ones.',
    lines: [
      {
        label: SO_FAR,
        text: 'Rat kidneys stored as glass for up to 100 days were rewarmed, transplanted, and kept their new hosts alive.[[han]]',
      },
      {
        label: STILL_OPEN,
        text: 'Whether it works at the size of a human organ, and for organs other than the kidney.',
      },
    ],
  },
  {
    n: 6,
    title: 'Borrow from animals that age slowly',
    text: 'Some animals far outlive their relatives. The Greenland shark lives at least 272 years, longer than any other animal with a backbone.[[shark]] A study could find what protects such animals and test it in others.',
    lines: [
      {
        label: SO_FAR,
        text: 'Mice given one gene from the naked mole-rat, the longest-lived rodent, had less cancer and lived longer.[[molerat]]',
      },
      {
        label: STILL_OPEN,
        text: 'Which of these protections could work in a human body, and at what cost.',
      },
    ],
  },
  {
    n: 7,
    title: 'Link the brain to a machine',
    text: 'Implants that read brain activity can give back abilities that illness took. A study could extend what they read, what they send back, or how long they last in the brain.',
    lines: [
      {
        label: SO_FAR,
        text: 'A person who lost clear speech to ALS had attempted speech turned into text at 62 words a minute. Natural conversation runs at about 160.[[willett]]',
      },
      {
        label: STILL_OPEN,
        text: 'Whether such links can do more than restore what was lost, and whether they should.',
      },
    ],
  },
];

/** The invitation that closes the list, above the apply button. */
export const ITEMS_CLOSE = {
  title: 'Or suggest your own.',
  text: 'Any careful study of how human life could be made longer or healthier is welcome, including one that expects a direction to fail.',
};

/* How to apply -------------------------------------------------------------- */

export const APPLY_HEAD: Headline = { text: 'How to', emphasis: 'apply.' };

/** One or two short sentences on what is asked for and how long it is. */
export const APPLY_LEAD =
  'Two pages are enough. Say what you would test, and what result would count against it.';

/** How long, for the mark on the sheet. */
export const APPLY_LENGTH = '2 pages';

/** The parts of an application, each one thing to do. */
export const APPLY_PARTS = [
  {
    title: 'Describe your study',
    text: 'What you would test, in what or in whom, and what it might show.',
  },
  {
    title: 'Say what would prove it wrong',
    text: 'The result that would count against your idea, stated before the data.',
  },
  {
    title: 'Introduce your team',
    text: 'Who would do the work, and what you already have in place.',
  },
  {
    title: 'Give a timeline and cost',
    text: 'A rough schedule and a total, with the largest costs named.',
  },
] as const;

/* What happens next --------------------------------------------------------- */

export const TIMELINE_HEAD: Headline = { text: 'What happens', emphasis: 'next.' };

/** From applying to a funded study, in order: four steps, each with a small picture. */
export const TIMELINE = [
  {
    title: 'You submit',
    text: 'Your proposal is posted publicly on ResearchHub under this call.',
  },
  {
    title: 'It is reviewed in the open',
    text: 'Other scientists review it on the page, where you can answer them.',
  },
  {
    title: 'A decision',
    text: 'The funder chooses which proposals to back, guided by those reviews.',
  },
  {
    title: 'Work is funded',
    text: 'The study starts, and its results are shared openly, whatever they show.',
  },
] as const;

/* Applying, in the workspace ------------------------------------------------ */

/** One or two sentences on what the call is after, for the top of the guide. */
export const GUIDE_SUMMARY =
  'Research that could extend healthy human life: measuring ageing, repairing its damage, replacing or preserving organs, and more. Say what you would test and what would prove it wrong.';

/** Null shows the grant's own amount. */
export const GUIDE_FUNDING_LABEL: string | null = null;

export const PROPOSAL_GUIDE: RfpGuide = {
  summary: GUIDE_SUMMARY,
  include: APPLY_PARTS.map((p) => ({ title: p.title, text: p.text })),
  length: 'about 2 pages',
  documentName: DOCUMENT_NAME,
  ...(GUIDE_FUNDING_LABEL ? { fundingLabel: GUIDE_FUNDING_LABEL } : {}),
  starter: [
    `I’m writing a ${DOCUMENT_NAME} for the ${CALL_NAME} call.`,
    'My study: [what you would test, in what or in whom, and what it might show]',
    'What would prove it wrong: [the result that would count against the idea]',
    'My team: [who would do it, and what you already have]',
    'Timeline and cost: [a rough timeline and total]',
  ].join('\n\n'),
  pageHref: '/longevity',
};

/* Giving -------------------------------------------------------------------- */

/** The contribute panel's words, opened by the fund button. */
export const FUND_PANEL: FundPanelCopy = {
  headerTitle: FUND_LABEL,
  successTitle: 'You put {amount} toward the research',
  successText: 'Thank you for backing the work under this call.',
  ...(TAX_LINE ? { taxLine: TAX_LINE } : {}),
};

/** "Talk to us", shown before the FAQs only when `TALK_TO_TEAM` in rfp.ts is set (a raise). */
export const TALK = {
  title: 'Talk to us',
  text: 'For a larger gift, or a question about how the money is used, talk to the team.',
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
 * DRAFT until the call's terms are set (see the note at the top). Who can
 * apply, the deadline and award sizes are not asked here because nobody has
 * answered them yet.
 *
 * TODO(launch): replace "When does the call open?" with the deadline, and
 * add who can apply and how large awards are, from the funder.
 */
export const FAQ: Faq[] = [
  {
    q: 'How do I apply?',
    a: `Click ${APPLY_LABEL} and draft it with the AI assistant. Proposals are posted publicly on ResearchHub under this call.`,
  },
  {
    q: 'When does the call open?',
    a: 'It has not opened yet. When it does, this page will show the funding and take proposals.',
  },
  {
    q: 'What kind of work fits?',
    a: 'Any careful study of how human life could be made longer or healthier: in cells, animals, people or data. The seven directions are places to start, not limits.',
  },
  {
    q: 'Is this about living forever?',
    a: 'No. Nobody knows whether the limit can move at all. The call funds studies that test one step at a time, and a clear negative result counts as a result.',
  },
  {
    q: 'Is enhancing people in scope?',
    a: 'Yes, when it is tested as carefully as a treatment would be. Work that restores a lost ability and work that goes beyond it are held to the same evidence.',
  },
  {
    q: 'What care must a study take?',
    a: 'Work with people or animals needs ethics approval before it starts. No one is offered an unproven treatment as if it were proven.',
  },
  {
    q: 'Can I propose my own idea?',
    a: 'Yes. A study outside the seven directions is welcome, and so is one that expects a direction to fail.',
  },
  {
    q: 'What happens to the results?',
    a: 'They are shared openly on ResearchHub, with the data and methods, whatever they show.',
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

/** Only what the page's words rest on, in the order the page first cites them. */
export const REFERENCES: Reference[] = [
  {
    key: 'owid',
    label:
      'Dattani, Rodés-Guirao, Ritchie, Ortiz-Ospina and Roser, “Life Expectancy”, Our World in Data, 2023',
    url: 'https://ourworldindata.org/life-expectancy',
  },
  {
    key: 'calment',
    label: 'Guinness World Records, “Oldest person ever” (Jeanne Calment, 1875–1997)',
    url: 'https://www.guinnessworldrecords.com/world-records/oldest-person',
  },
  {
    key: 'gap',
    label:
      'Garmany and Terzic, “Global healthspan-lifespan gaps among 183 World Health Organization member states”, JAMA Network Open, 2024',
    url: 'https://doi.org/10.1001/jamanetworkopen.2024.50241',
  },
  {
    key: 'barbi',
    label:
      'Barbi et al., “The plateau of human mortality: demography of longevity pioneers”, Science, 2018',
    url: 'https://doi.org/10.1126/science.aat3119',
  },
  {
    key: 'dong',
    label: 'Dong, Milholland and Vijg, “Evidence for a limit to human lifespan”, Nature, 2016',
    url: 'https://doi.org/10.1038/nature19793',
  },
  {
    key: 'horvath',
    label: 'Horvath, “DNA methylation age of human tissues and cell types”, Genome Biology, 2013',
    url: 'https://doi.org/10.1186/gb-2013-14-10-r115',
  },
  {
    key: 'baker',
    label:
      'Baker et al., “Naturally occurring p16Ink4a-positive cells shorten healthy lifespan”, Nature, 2016',
    url: 'https://doi.org/10.1038/nature16932',
  },
  {
    key: 'ocampo',
    label:
      'Ocampo et al., “In vivo amelioration of age-associated hallmarks by partial reprogramming”, Cell, 2016',
    url: 'https://doi.org/10.1016/j.cell.2016.11.052',
  },
  {
    key: 'macip',
    label:
      'Macip et al., “Gene therapy-mediated partial reprogramming extends lifespan and reverses age-related changes in aged mice”, Cellular Reprogramming, 2024',
    url: 'https://doi.org/10.1089/cell.2023.0072',
  },
  {
    key: 'kawai',
    label:
      'Kawai et al., “Xenotransplantation of a porcine kidney for end-stage kidney disease”, New England Journal of Medicine, 2025',
    url: 'https://doi.org/10.1056/NEJMoa2412747',
  },
  {
    key: 'han',
    label:
      'Han et al., “Vitrification and nanowarming enable long-term organ cryopreservation and life-sustaining kidney transplantation in a rat model”, Nature Communications, 2023',
    url: 'https://doi.org/10.1038/s41467-023-38824-8',
  },
  {
    key: 'shark',
    label:
      'Nielsen et al., “Eye lens radiocarbon reveals centuries of longevity in the Greenland shark”, Science, 2016',
    url: 'https://doi.org/10.1126/science.aaf1703',
  },
  {
    key: 'molerat',
    label:
      'Zhang et al., “Increased hyaluronan by naked mole-rat Has2 improves healthspan in mice”, Nature, 2023',
    url: 'https://doi.org/10.1038/s41586-023-06463-0',
  },
  {
    key: 'willett',
    label: 'Willett et al., “A high-performance speech neuroprosthesis”, Nature, 2023',
    url: 'https://doi.org/10.1038/s41586-023-06377-x',
  },
];
