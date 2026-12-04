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
 * Nothing in the call is left off: the clues and the doubts, the six things
 * a team may do, every part of a submission, eligibility, the timeline,
 * the prizes and the conditions (open data, conduct, budget) are all here,
 * some only as a FAQ. The 13 collections' plate counts and the plates lost
 * over the years are the ones the call lists. Figures carry their source;
 * they were taken from the sources the call lists, 30 November 2026, and
 * read again on 3 December 2026.
 *
 * The call names the application a "pre-registration" and calls it "your
 * submission"; the page says "submission" throughout (Kobe, 3 December
 * 2026), and keeps the call's rule that it is written before any analysis.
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

/** The call's application, which it says is the whole of it: "This is your submission". */
export const DOCUMENT_NAME = 'submission';
export const DOCUMENT_PLURAL = 'submissions';

/** The words on the page's two buttons, and their short forms for a phone's bar. */
export const APPLY_LABEL = 'Make a submission';
export const APPLY_SHORT = 'Submit';
export const FUND_LABEL = 'Fund the search';
export const FUND_SHORT = 'Fund';

/** What the apply button says before the RFP is live. */
export const APPLY_SOON = 'Submissions open soon.';

/** The anchor of the "How to apply" section. */
export const HOW_TO_APPLY_ID = 'how-to-apply';

/* The prizes and the deadline ----------------------------------------------- */

/**
 * The three prizes the call states. They are the call's terms, which the
 * RFP post holds only as text, so they are typed here; the money raised,
 * shown beside them, is the live RFP's.
 */
export const PRIZES = [
  { place: 1, name: 'First prize', usd: 75000 },
  { place: 2, name: 'Second prize', usd: 50000 },
  { place: 3, name: 'Third prize', usd: 25000 },
] as const;
export const PRIZE_TOTAL_USD = 150000;

/** The last day for submissions, ISO. */
export const ENTRY_DEADLINE = '2027-01-15';

/* Hero ---------------------------------------------------------------------- */

export const HERO: Headline & { lead: string } = {
  text: 'Lost Light:',
  emphasis: 'The Sky Before Satellites',
  lead: 'In 1950 a glass plate caught nine points of light seen on no other picture of that sky.[[plate1950]] Astronomers dispute what they were. Search other old plates, find out, and win one of three prizes.',
};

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

/* The prizes ------------------------------------------------------------------ */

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

/** How the prizes work: four short facts beside the prizes. */
export const PRIZE_NOTES = [
  {
    title: 'Paid for finished work',
    text: 'Prizes are awards for completed work, not grants paid up front.',
  },
  {
    title: 'Chosen by judges',
    text: 'Judges convene within two weeks of the report deadline to choose the winners.',
  },
  {
    title: 'A paper, submitted',
    text: 'The top awards need a paper submitted to a peer-reviewed journal. It need not be accepted yet.',
  },
  {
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
    text: 'War destroyed more than half of Potsdam’s Carte du Ciel plates. The rest fade, grow mold, flake and crack in storage.[[potsdam]][[decay]]',
  },
] as const;

/**
 * The call's chart of plate archives: what each collection reports holding.
 * `plates` sets the bar's length; `says` is the count as the call words it.
 */
export const COLLECTIONS_TITLE = 'Where the plates are';
export const COLLECTIONS_LEAD =
  'The thirteen collections the call lists report about 2 million plates between them. Counts mix direct sky images, spectra and some film.';

export interface Collection {
  name: string;
  place: string;
  plates: number;
  says: string;
  url: string;
}

export const COLLECTIONS: Collection[] = [
  {
    name: 'Harvard',
    place: 'USA',
    plates: 500000,
    says: 'more than 500,000',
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

/**
 * Plates lost, or nearly lost, over the years: the cases the call's sources
 * list under "Plates lost, damaged or at risk", in order. `lost` is true
 * where plates were destroyed, false where they were saved. The last entry
 * is the slow loss, every year, everywhere.
 */
export const LOSSES_TITLE = 'Lost suddenly, and slowly';
export const LOSSES_LEAD =
  'Every plate in storage fades, grows mold, flakes or cracks a little more each year, and war, fire and floods take whole drawers at once.[[decay]]';

export interface Loss {
  year: number;
  place: string;
  text: string;
  lost: boolean;
}

export const LOSSES: Loss[] = [
  {
    year: 1944,
    place: 'At sea',
    text: 'A ship carrying Harvard’s plates from Bloemfontein, South Africa, sank: a fifth of a year’s plates gone.[[robin]]',
    lost: true,
  },
  {
    year: 1945,
    place: 'Potsdam',
    text: 'Only 977 of about 2,200 Carte du Ciel plates survived World War II.[[potsdam]]',
    lost: true,
  },
  {
    year: 1997,
    place: 'Cerro Tololo',
    text: 'An earthquake in Chile. The plates narrowly survived.[[rescues]]',
    lost: false,
  },
  {
    year: 2002,
    place: 'Michigan',
    text: 'Fifty years of plates thrown out to make room for a lab. Volunteers rescued them.[[rescues]]',
    lost: false,
  },
  {
    year: 2003,
    place: 'Mount Stromlo',
    text: 'A wildfire near Canberra. The plates narrowly survived.[[rescues]]',
    lost: false,
  },
  {
    year: 2016,
    place: 'Harvard',
    text: 'A burst pipe soaked about 61,000 plates. They were saved; the scanner was not.[[flood]]',
    lost: false,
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
  'Search any observatory’s plates except Palomar’s, exposed before Sputnik. Your submission covers whichever of these apply.';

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

export const APPLY_HEAD: Headline = { text: 'How to', emphasis: 'apply.' };

export const APPLY_LEAD =
  'Your submission is your whole application, written before any analysis. Read the Recommendations for Future Replications first.[[recommendations]]';

/** The mark on the sheet. The call sets no length; it sets when. */
export const APPLY_LENGTH = 'Before analysis';

/** The parts of a submission, as the call lists them, each one thing to do. */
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

export const TIMELINE_HEAD: Headline = { text: 'What happens', emphasis: 'next.' };

export const TIMELINE = [
  {
    title: 'You submit your plan',
    text: 'On ResearchHub, by 15 January 2027, before any analysis.',
  },
  {
    title: 'Experts give feedback',
    text: 'Invited reviewers comment on your method, never on what answer to find.',
  },
  {
    title: 'You do the work',
    text: 'Register your sample’s checksum, then run the plan. Report, transient lists and code are due within nine months.',
  },
  {
    title: 'Judges choose awards',
    text: 'Within two weeks of the report deadline, judges choose the three prizes.',
  },
] as const;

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
  successTitle: 'You put {amount} toward the search',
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
    q: 'How do I apply?',
    a: `Click ${APPLY_LABEL} and draft it with the AI assistant. It is posted on ResearchHub and is your only application step; no letter of intent is needed.`,
  },
  {
    q: 'Who can apply?',
    a: 'Observatories, university teams and citizen scientists anywhere. Those who have published peer-reviewed studies on the Palomar transients, the VASCO team, and the challenge’s organizers and judges cannot compete for prizes, though they may still publish replications.',
  },
  {
    q: 'Is there a deadline?',
    a: 'Submissions are due 15 January 2027. Reports, transient lists and code are due nine months later; teams digitizing a new collection can ask for more time.',
  },
  {
    q: 'How large are the awards?',
    a: 'First $75,000, second $50,000 and third $25,000: $150,000 in all, paid for completed work, not up front. Null and refuting results are as eligible as confirmations; the top awards need a paper submitted to a peer-reviewed journal, though not yet accepted.',
  },
  {
    q: 'Which plates count?',
    a: 'Photographic plates from any observatory except Palomar, exposed before Sputnik 1’s launch on 4 October 1957, whenever they were digitized.',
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
    q: 'What else is expected?',
    a: 'Once the analysis is done, transient lists, metadata, code and results are shared openly, and the code regenerates every figure from the public data. Contributions stay respectful whatever the outcome.',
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
    key: 'robin',
    label:
      'The Harvard Crimson (1945). Astronomical plates lost as ship is sunk: the S.S. Robin Goodfellow, 1944.',
    url: 'https://www.thecrimson.com/article/1945/3/13/astronomical-plates-lost-as-ship-is/',
  },
  {
    key: 'rescues',
    label:
      'Physics Today (2003). Astronomers save historic plates: Michigan, Cerro Tololo and Mount Stromlo.',
    url: 'https://physicstoday.aip.org/news/astronomers-save-historic-plates',
  },
  {
    key: 'flood',
    label: 'The Harvard Crimson (2016). A burst pipe soaks about 61,000 astronomical plates.',
    url: 'https://www.thecrimson.com/article/2016/3/29/astronomical-photo-plates-saved/',
  },
  {
    key: 'decay',
    label: 'Harvard Library Preservation Services. Historic glass astronomical plates.',
    url: 'https://preservation.library.harvard.edu/historic-glass-astronomical-plates',
  },
];
