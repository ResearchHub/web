import type { RfpGuide } from '@/components/AIMode/rfpGuide';
import type { FundPanelCopy } from '@/components/RfpLanding/LiveRfpActions';
import { TAX_LINE } from './rfp';

/**
 * The page's own words, shortened from the call: the RFP post "Lost Light:
 * The Sky Before Satellites" (ResearchHub post 32931, as it read on 30
 * November 2026). Where the challenge's own site
 * (lostlightproject.netlify.app) differs from the post, the post wins: the
 * site still describes a letter of intent first, which the post drops.
 *
 * The page presents the call as what it calls itself, an open challenge
 * with prizes: the hero leads with the prize money and the closing date,
 * and the prizes, the rules, the dates, the resources the call provides and
 * its advisory committee each have a section (read again against the post,
 * 2 December 2026).
 *
 * Nothing in the call is left off: the night of 12 April 1950, the clues
 * and the doubts, what either answer would mean, the six things a team may
 * do, every part of a pre-registration, eligibility, the timeline, the
 * prizes and the conditions (open data, conduct, budget) are all here. The
 * 13 collections' plate counts are the ones in the call's chart. Figures
 * carry their source; they were taken from the sources the call lists, 30
 * November 2026. The call's link to the challenge's own site is not
 * carried over.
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
 */
export const CALL_NAME = 'Project Lost Light';

/** Who the call is from, as it reads after "A request for proposals from". */
export const CALL_FROM = 'Project Lost Light';

/** The call asks for a pre-registration, and says it is the whole application. */
export const DOCUMENT_NAME = 'pre-registration';
export const DOCUMENT_PLURAL = 'pre-registrations';

/** The words on the page's two buttons, and their short forms for a phone's bar. */
export const APPLY_LABEL = 'Enter the challenge';
export const APPLY_SHORT = 'Enter';
export const FUND_LABEL = 'Add to the prize fund';
export const FUND_SHORT = 'Fund';

/** What the apply button says before the RFP is live. */
export const APPLY_SOON = 'Entries open soon.';

/** The anchor of the "How to enter" section, and the words of the links to it. */
export const HOW_TO_APPLY_ID = 'how-to-enter';
export const HOW_TO_APPLY_LABEL = 'How to enter';

/* The prizes and the dates ---------------------------------------------------- */

/**
 * The three prizes the call states. They are the call's terms, which the
 * RFP post holds only as text, so they are typed here; the size of the pool
 * shown beside them is the live RFP's.
 */
export const PRIZES = [
  { place: 1, name: 'First prize', short: '1st', usd: 75000 },
  { place: 2, name: 'Second prize', short: '2nd', usd: 50000 },
  { place: 3, name: 'Third prize', short: '3rd', usd: 25000 },
] as const;
export const PRIZE_TOTAL_USD = 150000;

/** The call's window for pre-registrations, ISO dates. */
export const ENTRY_OPENED = '2026-10-15';
export const ENTRY_DEADLINE = '2027-01-15';

/* Hero ---------------------------------------------------------------------- */

export const HERO: Headline & { lead: string } = {
  text: 'Lost Light:',
  emphasis: 'The Sky Before Satellites',
  lead: 'In 1950 a glass plate caught nine points of light seen on no other picture of that sky.[[plate1950]] Astronomers dispute what they were. Search other old plates, find out, and win one of three prizes.',
};

/** The line above the headline: what this is, before the prize money. */
export const HERO_KICKER = 'Open challenge';

/* The story: one night in April 1950 ------------------------------------------ */

export const STORY_HEAD: Headline = { text: 'One night in', emphasis: 'April 1950.' };

export const STORY = [
  {
    id: 'exposure',
    title: 'A telescope takes a picture',
    text: 'On 12 April 1950 a telescope on Palomar Mountain in California recorded a small patch of sky on a glass plate. It was developed, labelled and put away.',
  },
  {
    id: 'nine',
    title: 'Nine points that are not stars',
    text: 'Seventy years later, researchers found nine points of light on it, close together. They are not on a picture taken half an hour earlier, on one taken six days later, or in any modern survey.[[plate1950]]',
  },
  {
    id: 'nothing',
    title: 'Nothing human was up there',
    text: 'In April 1950 nothing human-made was in orbit. Sputnik would not launch for another seven years.[[sputnik]]',
  },
] as const;

/* The row: what the Palomar plates seem to show ----------------------------- */

export interface Idea {
  /** Names its icon (`IdeaIcon`). */
  id: string;
  figure?: string;
  /** A plain name, three to five words. */
  name: string;
  /** One or two short sentences. */
  says: string;
  line?: string;
}

export const IDEAS_HEAD: Headline = { text: 'What the flashes', emphasis: 'seem to show.' };

/** Optional: one or two short sentences under the row's headline. */
export const IDEAS_LEAD: string | null =
  'Tens of thousands have been reported on old Palomar plates, some in clusters or rows, some perhaps artifacts.[[solano]][[shadow]] Researchers argue each was likely under a second long, like a glint off a mirror.[[plate1950]]';

export const IDEA_LINE_LABEL: string | null = null;

export const IDEAS: Idea[] = [
  {
    id: 'shadow',
    name: 'Fewer in Earth’s shadow',
    says: 'Fewer appear where sunlight cannot reach, about 20,000 to 36,000 km up: what something that reflects sunlight would show.[[shadow]]',
  },
  {
    id: 'dates',
    name: 'More on certain dates',
    says: 'More appear around 1950s nuclear tests and waves of sighting reports. An independent reanalysis reproduced both; both are disputed.[[nuclear]][[doherty]]',
  },
  {
    id: 'storms',
    name: 'Fewer during magnetic storms',
    says: 'One recent preprint reports this: an odd pattern for a speck of dust on a plate, if it holds up.[[cann]]',
  },
  {
    id: 'defects',
    name: 'Or flaws in the plates',
    says: 'Some astronomers argue they are defects or scanning errors.[[watters]][[reply]] Others find flashes on Hamburg plates blurred by the telescope as nearby stars are.[[busko]]',
  },
];

/* The prizes -------------------------------------------------------------------- */

export const PRIZES_HEAD: Headline = { text: 'Three prizes, for', emphasis: 'either answer.' };

export const PRIZES_LEAD =
  'Null and refuting results are just as eligible as confirmations. Either way, the question deserves a real answer.';

/** What each answer would mean, as the call puts it. */
export const OUTCOMES = [
  {
    id: 'real',
    title: 'If the findings hold up',
    text: 'Tens of thousands of flat, reflective objects were circling Earth before humans had launched anything at all.',
  },
  {
    id: 'not',
    title: 'If they do not',
    text: 'We learn something important about how to read the historical sky.',
  },
] as const;

/** How the prizes work: four short facts under the podium. */
export const PRIZE_NOTES = [
  {
    id: 'after',
    title: 'Paid for finished work',
    text: 'Prizes are awards for completed work, not grants paid up front.',
  },
  {
    id: 'judges',
    title: 'Chosen by judges',
    text: 'Judges convene within two weeks of the submission deadline to choose the winners.',
  },
  {
    id: 'paper',
    title: 'A paper, submitted',
    text: 'The top awards need a paper submitted to a peer-reviewed journal. It need not be accepted yet.',
  },
  {
    id: 'more',
    title: 'More awards to come',
    text: 'Money the public adds goes toward further awards for methodological originality, and to encourage scanning plates and sharing their data.',
  },
] as const;

/* A second setup section: why the archives ---------------------------------- */

/**
 * The call's case for scanning the world's plates, a different kind of
 * material from the row: not what the flashes are, but why the answer has
 * to come from archives that are still in drawers.
 */
export const ARCHIVE_HEAD: Headline = { text: 'A sky we can never photograph', emphasis: 'again.' };

export const ARCHIVE_POINTS = [
  {
    title: 'No satellites in the way',
    text: 'Plates taken before October 1957 show a sky with nothing human in orbit. Every point of light on them was natural, or a mystery.[[sputnik]]',
  },
  {
    title: 'Mostly still in drawers',
    text: 'Estimates for the world start at 2 to 3 million plates. Harvard’s are scanned; many others only in part, or not at all.[[wfpdb]][[harvard]]',
  },
  {
    title: 'Lost a little every year',
    text: 'War destroyed more than half of Potsdam’s Carte du Ciel plates, and a burst pipe soaked about 61,000 of Harvard’s in 2016. The rest fade, grow mold, flake and crack in storage.[[potsdam]][[flood]][[decay]]',
  },
] as const;

/**
 * The call's chart of plate archives: what each collection reports holding.
 * `plates` sets the bar's length; `says` is the count as the call words it.
 */
export const COLLECTIONS_TITLE = 'Where the plates are';
export const COLLECTIONS_LEAD =
  'Thirteen collections report about 2.1 million plates between them. Counts mix direct sky images, spectra and some film.';

export interface Collection {
  name: string;
  place: string;
  plates: number;
  says: string;
  note?: string;
  url: string;
}

export const COLLECTIONS: Collection[] = [
  {
    name: 'Harvard',
    place: 'USA',
    plates: 500000,
    says: 'more than 500,000',
    note: 'fully scanned, 2024',
    url: 'https://aas.org/posts/news/2024/03/harvards-dasch-scanning-project-now-complete',
  },
  {
    name: 'PARI / APDA',
    place: 'USA',
    plates: 500000,
    says: 'nearly 500,000',
    url: 'https://www.pari.edu/research/apda/',
  },
  {
    name: 'Sonneberg',
    place: 'Germany',
    plates: 300000,
    says: 'about 300,000',
    url: 'https://www.uni-marburg.de/en/fb13/astronomy/research/photographic-plates/photometric-analysis-of-the-sonneberg-archive-plates',
  },
  {
    name: 'Carnegie Observatories',
    place: 'USA',
    plates: 200000,
    says: 'over 200,000',
    url: 'https://carnegiescience.edu/about/history/archives/plate-archives',
  },
  {
    name: 'Yerkes',
    place: 'USA',
    plates: 175000,
    says: 'more than 175,000',
    url: 'https://www.lib.uchicago.edu/collex/collections/yerkes-plates/about/',
  },
  {
    name: 'Lick',
    place: 'USA',
    plates: 150000,
    says: 'about 150,000',
    url: 'https://collections.ucolick.org/archives_on_line/about.html',
  },
  {
    name: 'Haute-Provence',
    place: 'France',
    plates: 71000,
    says: 'about 71,000',
    url: 'https://www.aanda.org/articles/aa/pdf/2021/08/aa40472-21.pdf',
  },
  {
    name: 'Sternberg',
    place: 'Russia',
    plates: 60000,
    says: 'about 60,000',
    url: 'https://arxiv.org/abs/1403.5334',
  },
  {
    name: 'Leiden',
    place: 'Netherlands',
    plates: 40000,
    says: 'about 40,000',
    url: 'https://www.cosmos.esa.int/documents/332006/1157523/173752_rh_plates.pdf',
  },
  {
    name: 'Byurakan',
    place: 'Armenia',
    plates: 37000,
    says: 'about 37,000',
    url: 'https://combao.bao.am/AllIssues/2021/97-104.pdf',
  },
  {
    name: 'UK Schmidt',
    place: 'UK',
    plates: 19000,
    says: 'about 19,000',
    url: 'https://www.roe.ac.uk/ifa/wfau/ukstu/platelib.html',
  },
  {
    name: 'Nice / Calern',
    place: 'France',
    plates: 11800,
    says: 'about 11,800',
    url: 'https://www.aanda.org/articles/aa/pdf/2021/08/aa40472-21.pdf',
  },
  {
    name: 'Vatican Observatory',
    place: 'Vatican',
    plates: 10000,
    says: 'almost 10,000',
    url: 'https://plate-archive.org/cms/info/vatican-observatory/',
  },
];

/* The list: how a team can take part ---------------------------------------- */

export interface Item {
  /** Its number in the list, which names its picture (`ItemPicture`). */
  n: number;
  title: string;
  text: string;
  /** The call gives each activity a line, so the list carries no labelled lines. */
  lines: { label: string; text: string }[];
}

export const ITEMS_HEAD: Headline = { text: 'How you can', emphasis: 'take part.' };

export const ITEMS_LEAD: string | null =
  'Search any observatory’s plates except Palomar’s, exposed before Sputnik. Your pre-registration covers whichever of these apply.';

export const ITEMS: Item[] = [
  {
    n: 1,
    title: 'Scan a collection, if it needs it',
    text: 'Optional. If your plates have never been digitized, scan them and make the images public. Teams digitizing a new collection can ask for more time.',
    lines: [],
  },
  {
    n: 2,
    title: 'Find the points that appear once',
    text: 'Pick out point sources seen on a single exposure only, using the challenge’s criteria or your own methods. Detection code is provided.',
    lines: [],
  },
  {
    n: 3,
    title: 'Publish everything openly',
    text: 'Share your transient catalogue, metadata and results. Post your papers on arXiv and submit them to a peer-reviewed journal.',
    lines: [],
  },
  {
    n: 4,
    title: 'Compare with other observatories',
    text: 'Set your results beside other teams’ to find common patterns, systematic differences and effects of one observatory alone.',
    lines: [],
  },
  {
    n: 5,
    title: 'Repeat the published analyses',
    text: 'Replicate earlier analyses with your own archive, and explore new questions about the flashes.',
    lines: [],
  },
  {
    n: 6,
    title: 'Add your findings to the project',
    text: 'Contribute what you find to Project Lost Light, so the pre-Sputnik flashes can be checked independently.',
    lines: [],
  },
];

/** The invitation that closes the list, above the apply button. */
export const ITEMS_CLOSE = {
  title: 'Or bring a question of your own.',
  text: 'New questions about the flashes are welcome, on any archive but Palomar’s.',
};

/* How to apply -------------------------------------------------------------- */

export const APPLY_HEAD: Headline = { text: 'How to', emphasis: 'enter.' };

export const APPLY_LEAD =
  'Your pre-registration is your entry, written before any analysis. No letter of intent is needed. Read the Recommendations for Future Replications first.[[recommendations]]';

/** The mark on the sheet. The call sets no length; it sets when. */
export const APPLY_LENGTH = 'Before analysis';

/** The parts of a pre-registration, as the call lists them, each one thing to do. */
export const APPLY_PARTS = [
  {
    title: 'Name your plates',
    text: 'Your data source: which archive, and which plates.',
  },
  {
    title: 'State your aims',
    text: 'What your study sets out to test.',
  },
  {
    title: 'Fix your methods in advance',
    text: 'Transient criteria, study sample, control sample, and how you normalize, with reasons.',
  },
  {
    title: 'Outline the analysis',
    text: 'A brief plan with controls, and how your method may shape the effect.',
  },
  {
    title: 'Enter a budget of 0',
    text: 'Awards come after the work, not up front.',
  },
] as const;

/* What happens next --------------------------------------------------------- */

export const TIMELINE_HEAD: Headline = { text: 'Key', emphasis: 'dates.' };

/** The call's timeline. `when` is the date or the span the call gives each step. */
export const TIMELINE = [
  {
    when: '15 October 2026',
    title: 'Entries open',
    text: 'Pre-register on ResearchHub, before any analysis.',
  },
  {
    when: '15 January 2027',
    title: 'Entries close',
    text: 'Invited experts give feedback on your method, never on what answer to find.',
  },
  {
    when: 'Nine months',
    title: 'You do the work',
    text: 'Register your sample’s checksum, then run your plan. Report, transient lists and code are due within nine months.',
  },
  {
    when: 'Two weeks later',
    title: 'Judges choose the winners',
    text: 'Within two weeks of the submission deadline, judges choose the three prizes.',
  },
] as const;

/* The rules --------------------------------------------------------------------- */

export const RULES_HEAD: Headline = { text: 'The', emphasis: 'rules.' };

/** The call's eligibility and guidelines, one rule each. `id` names its icon. */
export const RULES = [
  {
    id: 'plates',
    title: 'Old plates, not Palomar’s',
    text: 'Search photographic plates from any observatory except Palomar, exposed before Sputnik 1’s launch on 4 October 1957, whenever they were digitized.',
  },
  {
    id: 'who',
    title: 'Open to everyone',
    text: 'Observatories, university teams and citizen scientists, anywhere in the world.',
  },
  {
    id: 'clean',
    title: 'A clean slate',
    text: 'Those who have published peer-reviewed studies on the Palomar transients, the VASCO team, and the challenge’s organizers and judges cannot compete. They may still publish replications.',
  },
  {
    id: 'first',
    title: 'Method first, data second',
    text: 'Fix your transient criteria, study sample, control sample and normalization in advance. Before any analysis, register your sample or its checksum with a timestamp; the final data must match.',
  },
  {
    id: 'open',
    title: 'Everything in the open',
    text: 'Once the analysis is done, transient lists, metadata, code and results are shared openly, and the code regenerates every figure from the public data.',
  },
  {
    id: 'respect',
    title: 'Stay respectful',
    text: 'Whatever the outcome: no personal attacks, harassment or defamatory insinuations.',
  },
] as const;

/* The starter kit --------------------------------------------------------------- */

export const KIT_HEAD: Headline = { text: 'Your starter', emphasis: 'kit.' };

export const KIT_LEAD =
  'What the challenge provides. A new peer-reviewed study uses machine learning to sharpen the search on Palomar plates and makes its sample public; the next step is other observatories’ plates.[[ml]]';

/** The call's resources. `id` names its icon; a null `url` is one still to come. */
export const KIT: {
  id: string;
  title: string;
  by: string | null;
  tag: string;
  url: string | null;
}[] = [
  {
    id: 'read',
    title: 'Recommendations for future replications',
    by: 'B. Villarroel',
    tag: 'Read first',
    url: 'https://vasconsite.wordpress.com/2026/07/11/replications-validations-and-exciting-developments/',
  },
  {
    id: 'pipeline',
    title: 'Reference transient detection pipeline',
    by: null,
    tag: 'Code',
    url: 'https://github.com/dca-doherty/VASCO-challenge',
  },
  {
    id: 'shadow',
    title: 'Earth shadow computation code',
    by: 'G. Nir',
    tag: 'Code',
    url: 'https://github.com/guynir42',
  },
  {
    id: 'sample',
    title: 'ML-filtered POSS‑I transient sample',
    by: 'vanish-bruehl26, SVO',
    tag: 'Catalog',
    url: 'https://svocats.cab.inta-csic.es/vanish-bruehl26/',
  },
  {
    id: 'palomar',
    title: 'Original Palomar plates, to explore',
    by: 'STScI',
    tag: 'Images',
    url: 'https://archive.stsci.edu/missions/dss/FitsArchive/',
  },
  {
    id: 'control',
    title: 'Control sample construction code and notes',
    by: null,
    tag: 'Coming soon',
    url: null,
  },
];

/* The advisors ------------------------------------------------------------------ */

export const ADVISORS_HEAD: Headline = { text: 'Scientific and technical', emphasis: 'advisors.' };

/** The call's Scientific and Technical Advisor Committee, as it lists them. */
export const ADVISORS = [
  'Beatriz Villarroel',
  'Stephen Bruehl',
  'Alina Streblyanska',
  'Brian Doherty',
  'Ivo Busko',
  'Brian Muraresku',
] as const;
export const ADVISORS_MORE = 'and others';

export const INDEPENDENCE =
  'Project Lost Light is an independent initiative inspired by earlier work by the VASCO collaboration, which first reported the Palomar transients. It is organized, funded and operated independently.';

/* Applying, in the workspace ------------------------------------------------ */

export const GUIDE_SUMMARY =
  'Project Lost Light rewards independent searches of pre-Sputnik photographic plates, from any observatory except Palomar, for brief star-like flashes, to find out whether they are real. Null and refuting results are as eligible as confirmations.';

export const GUIDE_FUNDING_LABEL: string | null = '$75k, $50k and $25k prizes';

export const PROPOSAL_GUIDE: RfpGuide = {
  summary: GUIDE_SUMMARY,
  include: APPLY_PARTS.map((p) => ({ title: p.title, text: p.text })),
  length: 'as long as your plan needs',
  documentName: DOCUMENT_NAME,
  ...(GUIDE_FUNDING_LABEL ? { fundingLabel: GUIDE_FUNDING_LABEL } : {}),
  starter: [
    `I’m writing a ${DOCUMENT_NAME} for the ${CALL_NAME} call.`,
    'Data source: [which archive and plates, exposed before 4 October 1957]',
    'Aims: [what the study will test]',
    'Methods: [transient criteria, study sample, control sample, normalization]',
    'Analytic plan: [the analysis and its controls]',
  ].join('\n\n'),
  pageHref: '/lostlight',
};

/* Giving -------------------------------------------------------------------- */

export const FUND_PANEL: FundPanelCopy = {
  headerTitle: FUND_LABEL,
  successTitle: 'You added {amount} to the prize fund',
  successText: 'Thank you for helping open up more of the historical sky.',
  ...(TAX_LINE ? { taxLine: TAX_LINE } : {}),
};

/** Not shown: this page is not a raise toward a goal. */
export const TALK = {
  title: 'Talk to us',
  text: 'For a larger gift, or a question about how the money is used.',
  button: 'Book a call',
};

/* FAQs ---------------------------------------------------------------------- */

export interface Faq {
  q: string;
  a: string;
}

export const FAQ: Faq[] = [
  {
    q: 'How do I enter?',
    a: `Click ${APPLY_LABEL} and draft your pre-registration with the AI assistant. It is posted on ResearchHub and is the only application step.`,
  },
  {
    q: 'When is the deadline?',
    a: 'Pre-registrations are due 15 January 2027. Reports, transient lists and code are due nine months later; teams digitizing a new collection can ask for more time.',
  },
  {
    q: 'Is any money paid up front?',
    a: 'No. Enter 0 in the budget field: the prizes are awarded for completed work, and a pre-registration does not entitle a team to a payment.',
  },
  {
    q: 'Can I get money to scan plates?',
    a: 'Possibly: contact Tyler Diorio (tyler@researchhub.com). Costs must be itemized and reasonably priced, pay for your own time is not allowed, and support is not guaranteed.',
  },
  {
    q: 'Where does money I give go?',
    a: 'To further awards for methodological originality, and to encourage scanning plates and sharing their data openly.',
  },
  {
    q: 'Who do I ask?',
    a: 'For questions and co-funding, contact Tyler Diorio (tyler@researchhub.com).',
  },
];

/* References ---------------------------------------------------------------- */

export interface Reference {
  key?: string;
  label: string;
  url?: string;
}

export const REFERENCES: Reference[] = [
  {
    key: 'plate1950',
    label:
      'Villarroel et al. (2021). Exploring nine simultaneously occurring transients on April 12th 1950. Scientific Reports 11, 12794.',
    url: 'https://www.nature.com/articles/s41598-021-92162-7',
  },
  {
    key: 'solano',
    label:
      'Solano, Villarroel & Rodrigo (2022). Discovering vanishing objects in POSS I red images using the Virtual Observatory. MNRAS 515, 1380–1391.',
    url: 'https://doi.org/10.1093/mnras/stac1552',
  },
  {
    key: 'shadow',
    label:
      'Villarroel et al. (2025). Aligned, multiple-transient events in the First Palomar Sky Survey. PASP 137, 104504.',
    url: 'https://doi.org/10.1088/1538-3873/ae0afe',
  },
  {
    key: 'nuclear',
    label:
      'Bruehl & Villarroel (2025). Transients in the Palomar Observatory Sky Survey (POSS-I) may be associated with nuclear testing and reports of unidentified anomalous phenomena. Scientific Reports 15, 34125.',
    url: 'https://www.nature.com/articles/s41598-025-21620-3',
  },
  {
    key: 'doherty',
    label:
      'Doherty (2026). Independent replication of nuclear test-transient correlations and Earth shadow deficit in POSS-I photographic plates. arXiv:2604.00056 (preprint).',
    url: 'https://arxiv.org/abs/2604.00056',
  },
  {
    key: 'cann',
    label:
      'Cann (2026). Geomagnetic storm suppression of photographic plate transient detections in the POSS-I archive. arXiv:2604.04950 (preprint).',
    url: 'https://arxiv.org/abs/2604.04950',
  },
  {
    key: 'watters',
    label:
      'Watters et al. (2026). Critical evaluation of studies alleging evidence for technosignatures in the POSS1-E photographic plates. arXiv:2601.21946 (preprint).',
    url: 'https://arxiv.org/abs/2601.21946',
  },
  {
    key: 'reply',
    label:
      'Villarroel, Streblyanska, Bruehl & Geier (2026). A response to Watters et al. (2026). arXiv:2602.15171 (preprint).',
    url: 'https://arxiv.org/abs/2602.15171',
  },
  {
    key: 'busko',
    label:
      'Busko (2026). Fast astronomical transients in archival photographic plates: using optical aberrations as a tool for discerning real images from plate artifacts. The Open Journal of Astrophysics 9.',
    url: 'https://doi.org/10.33232/001c.172381',
  },
  {
    key: 'ml',
    label:
      'Bruehl, Doherty, Streblyanska & Villarroel (2026). Use of machine learning to enhance detection of transient astronomical phenomena in historical observatory images. Scientific Reports 16, 31890.',
    url: 'https://doi.org/10.1038/s41598-026-66148-2',
  },
  {
    key: 'recommendations',
    label: 'Villarroel (2026). Recommendations for future replication efforts.',
    url: 'https://vasconsite.wordpress.com/2026/07/11/replications-validations-and-exciting-developments/',
  },
  {
    key: 'sputnik',
    label: 'NASA. Sputnik 1, launched 4 October 1957.',
    url: 'https://www.nasa.gov/image-article/sputnik-1/',
  },
  {
    key: 'wfpdb',
    label: 'Wide-Field Plate Database: about 2.2 million wide-field plates worldwide.',
    url: 'https://www.astro.sunysb.edu/fwalter/AST443/pdf/MTS_WFPDB-10YD.pdf',
  },
  {
    key: 'harvard',
    label: 'American Astronomical Society (2024). Harvard’s DASCH scanning project now complete.',
    url: 'https://aas.org/posts/news/2024/03/harvards-dasch-scanning-project-now-complete',
  },
  {
    key: 'potsdam',
    label:
      'Astronomy & Astrophysics (2024). Potsdam: 977 of about 2,200 Carte du Ciel plates survived World War II.',
    url: 'https://www.aanda.org/articles/aa/full_html/2024/07/aa48793-23/aa48793-23.html',
  },
  {
    key: 'flood',
    label: 'The Harvard Crimson (2016). A flood soaks about 61,000 astronomical plates.',
    url: 'https://www.thecrimson.com/article/2016/3/29/astronomical-photo-plates-saved/',
  },
  {
    key: 'decay',
    label: 'Harvard Library Preservation Services. Historic glass astronomical plates.',
    url: 'https://preservation.library.harvard.edu/historic-glass-astronomical-plates',
  },
];
