import type { RfpGuide } from '@/components/AIMode/rfpGuide';
import type { FundPanelCopy } from '@/components/RfpLanding/LiveRfpActions';
import { TAX_LINE } from './rfp';

/**
 * The page's own words. Everything here is the funder's call, shortened.
 *
 * Written on 2026-11-30 from the RFP post on ResearchHub (post 32943,
 * "Epothilone B and anesthetic sensitivity"), including its "Scientific
 * rationale and funding judgment" notes, which is where the row's four
 * findings and each award's "Would show" line come from. The four references
 * were checked against their PubMed records the same day. The call's
 * spelling (American) is kept.
 *
 * Left off the page, to be confirmed by the requester: the contact line for
 * questions and co-funding (a named person's email), and the detail of each
 * recommended design feature, which is named here and given in full in the
 * call itself (the footer links to it, and the workspace assistant reads it).
 *
 * Nothing is added to the call, and its hedges are kept. Live facts (the
 * amount, the funder, whether the call is open, the counts) are not here:
 * they come from the RFP (`rfp.ts`). The three award ceilings are the
 * call's own terms, which the RFP's single amount does not hold.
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
export const CALL_NAME = 'Epothilone B and anesthetic sensitivity';

/**
 * Who the call is from, as it reads after "A request for proposals from" in
 * the footer. The call speaks of "the Foundation"; the name is the one the
 * RFP's grant carries.
 */
export const CALL_FROM = 'the Athanatos Foundation';

/**
 * What applicants write, as the call names it, and more than one of them.
 * Every button, heading, count and answer uses these, and so does the
 * workspace (`documentName` in the guide below).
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
 * The call's own question, shortened: "Does epothilone B reproducibly change
 * responses to isoflurane?" A sentence anywhere in this file can carry its
 * source as `[[key]]`, the `key` of an entry in `REFERENCES`.
 */
export const HERO: Headline & { lead: string } = {
  // A no-break space keeps "B" with "epothilone".
  text: 'Does epothilone\u00a0B change',
  emphasis: 'anesthesia?',
  lead: 'Rodents given epothilone B, a drug that stabilizes microtubules, took longer to go under isoflurane in two studies from one laboratory. This call funds small, independent studies to strengthen or challenge that finding.',
};

/* The row: what has been reported ------------------------------------------- */

export interface Idea {
  /** Names its icon (`IdeaIcon`). */
  id: string;
  /** A figure shown large in place of the idea's number. Not used on this page. */
  figure?: string;
  /** A plain name, three to five words. */
  name: string;
  /** One or two short sentences. */
  says: string;
  /** One labelled line under it, when every idea has the same kind of fact to give. */
  line?: string;
}

export const IDEAS_HEAD: Headline = { text: 'What has been reported so', emphasis: 'far.' };

/** The label of each idea's extra line; none on this page. */
export const IDEA_LINE_LABEL: string | null = null;

export const IDEAS: Idea[] = [
  {
    id: 'rats',
    name: 'Rats went under later',
    says: 'In 2024, eight male rats took 69 seconds longer to lose the righting reflex after epothilone B.[[khan2024]] The before-and-after design leaves the drug entangled with time and repeated anesthesia.',
  },
  {
    id: 'mice',
    name: 'Mice did too',
    says: 'In 2026 the same laboratory added blinded scoring and saline controls. A day after 8 mg/kg, treated mice gained 29.1 seconds and controls 10.5; the effect was more evident in females.[[huang2026]]',
  },
  {
    id: 'cells',
    name: 'Swimming cells slowed less',
    says: 'Isoflurane slows the swimming of Tetrahymena, a single-celled organism. In 32 paired experiments, 10 nM epothilone B was reported to reduce that slowing.[[yu2026]]',
  },
  {
    id: 'sister',
    name: 'Epothilone D did the opposite',
    says: 'A separate laboratory found that prolonged epothilone D increased sensitivity to isoflurane. It is a different drug and schedule, so not a failed replication, but the direction is the opposite.[[li2025]]',
  },
];

/* The awards: the call's "Funding" table ------------------------------------ */

/**
 * What each award may be and when its public report is hoped for, as the
 * call's own table gives them. The RFP holds one amount (the fund), not
 * these three ceilings, so they are typed here; they open the list, in
 * plain view, and each item repeats its own.
 */
export interface Award {
  /** The list item it pays for. */
  n: number;
  name: string;
  /** The most it may be, in US dollars. */
  maxUsd: number;
  /** When its public report is indicated. */
  report: string;
}

export const AWARDS: Award[] = [
  {
    n: 1,
    name: 'Rodent replication',
    maxUsd: 15_000,
    report: '12 to 16 weeks after approvals and study initiation',
  },
  {
    n: 2,
    name: 'Tetrahymena replication',
    maxUsd: 5_000,
    report: '6 to 8 weeks after study initiation',
  },
  {
    n: 3,
    name: 'One addition or data audit',
    maxUsd: 3_000,
    report: 'Within the associated study, or 4 to 6 weeks after data receipt for an audit',
  },
];

/** The call's total fund ceiling, in US dollars. */
export const FUND_CEILING_USD = 23_000;

/** What the ceilings are, in the call's words, under the three figures. */
export const AWARDS_NOTE =
  'These are ceilings, not standard amounts, and lower-cost proposals are encouraged. Each award is a charitable gift to the institution, transferred in full once it confirms it will accept.';

/* The list: the call's three awards ------------------------------------------ */

export interface Item {
  /** Its number in the list, which names its picture (`ItemPicture`). */
  n: number;
  /** What it asks, eight words or fewer. */
  title: string;
  /** Two or three sentences. Its ceiling is in \`AWARDS\`, shown as a figure. */
  text: string;
  /** Two labelled lines, the same two labels on every item. */
  lines: { label: string; text: string }[];
}

export const ITEMS_HEAD: Headline = { text: 'What this call will', emphasis: 'fund.' };

export const ITEMS_LEAD: string | null =
  'Three awards. The two experiments may start independently, and a team may apply for either or both, though separate laboratories are preferred.';

export const ITEMS: Item[] = [
  {
    n: 1,
    title: 'A rodent replication with improved controls',
    text: 'Test whether the reported effect of epothilone B on isoflurane-induced loss of the righting reflex survives concurrent controls, blinded assessment, and measurements that tell altered sensitivity from altered uptake or general physiology. Start from the 2024 rat or 2026 mouse study.',
    lines: [
      {
        label: 'Would show',
        text: 'Whether the behavioral effect survives independent testing and better control of exposure, physiology and experimental order.',
      },
      {
        label: 'Asks for',
        text: 'Randomized concurrent vehicle controls, blinded scoring and prespecified outcome definitions. Recommended: one preregistered primary comparison, measured anesthetic concentration and physiology, a justified sample size, and females in a mouse study.',
      },
    ],
  },
  {
    n: 2,
    title: 'A replication in swimming single cells',
    text: 'Independently test whether epothilone B reduces the slowing of swimming that isoflurane causes in Tetrahymena pyriformis. Keep the published comparison, and improve control of exposure timing, cell tracking and experimental variation.',
    lines: [
      {
        label: 'Would show',
        text: 'Whether the drug-anesthetic interaction is reproducible in a cellular motility assay. Concordant results across systems would motivate further mechanism work.',
      },
      {
        label: 'Asks for',
        text: 'Recommended: four matched conditions, randomized order, blinded tracking that keeps identifiable slow cells, a defined exposure and delay to imaging, and independently prepared cultures across days.',
      },
    ],
  },
  {
    n: 3,
    title: 'One especially informative addition',
    text: 'A single reserve, allocated on scientific value and feasibility. A brain microtubule-stability assay linked to the rodent experiment is preferred, where the laboratory already has a validated method. A second Tetrahymena laboratory, a cellular specificity experiment, physiological measurements or an audit of the original data may receive it instead.',
    lines: [
      {
        label: 'Would show',
        text: 'For the assay, whether measured microtubule properties change at the behavioral time point. It would strengthen the biological link without by itself proving causation.',
      },
      {
        label: 'Asks for',
        text: 'A separately priced option or a short standalone proposal, with its added cost and what it can establish. An audit registers its plan before analysis and discloses prior data access.',
      },
    ],
  },
];

/** The invitation that closes the list, above the apply button. */
export const ITEMS_CLOSE = {
  title: 'Or propose a stronger experiment.',
  text: 'Within the award budget: say which uncertainty it resolves and how its outcomes would change the interpretation. Broad drug screens, clinical interventions and ultrasound development are outside scope.',
};

/* How to apply -------------------------------------------------------------- */

export const APPLY_HEAD: Headline = { text: 'How to', emphasis: 'apply.' };

export const APPLY_LEAD =
  'Aim for two pages plus an itemized budget; a brief methods appendix is welcome. Confirm before award that your institution will accept a gift.';

/** How long, for the mark on the sheet. */
export const APPLY_LENGTH = '2 pages + budget';

/**
 * The parts of an application, each one thing to do. The call lists them as
 * topics ("the question, design, controls, primary outcome, sample-size
 * rationale, team, existing resources, institutional contributions, approval
 * status, and timeline"); here they are grouped into four actions.
 */
export const APPLY_PARTS = [
  {
    title: 'Describe your study',
    text: 'The question, design, controls, primary outcome, sample-size rationale and drug preparation.',
  },
  {
    title: 'Say what each result would mean',
    text: 'What would support, weaken or leave the claim unresolved, and what effect size matters.',
  },
  {
    title: 'Introduce your team and lab',
    text: 'Who would do it, existing resources, institutional contributions and approval status.',
  },
  {
    title: 'Give a timeline and itemized budget',
    text: 'Name the award and a realistic start. Rodent budgets give strain, source and a supplier quote.',
  },
] as const;

/* What happens next --------------------------------------------------------- */

export const TIMELINE_HEAD: Headline = { text: 'What happens', emphasis: 'next.' };

export const TIMELINE = [
  { title: 'You submit', text: 'Two pages and a budget, through this call on ResearchHub.' },
  {
    title: 'It is weighed',
    text: 'On informativeness, independence, experience, feasibility and open outputs.',
  },
  {
    title: 'A decision',
    text: 'Early decisions are targeted after 14 days, the rest about one to two weeks later.',
  },
  {
    title: 'The gift is paid',
    text: 'In full to your institution, once it confirms it will accept the gift.',
  },
] as const;

/* Applying, in the workspace ------------------------------------------------ */

/** One or two sentences on what the call is after, for the top of the guide. */
export const GUIDE_SUMMARY =
  'Small, academically supervised studies that could quickly strengthen or challenge the finding that epothilone B changes responses to isoflurane: a rodent replication, a Tetrahymena replication, and one informative addition or data audit.';

/**
 * What the call offers. The grant holds one amount (the fund's ceiling plus
 * what others have added); the call's awards are three ceilings.
 */
export const GUIDE_FUNDING_LABEL: string | null = 'Awards up to $15k, $5k and $3k';

export const PROPOSAL_GUIDE: RfpGuide = {
  summary: GUIDE_SUMMARY,
  include: APPLY_PARTS.map((p) => ({ title: p.title, text: p.text })),
  length: 'about 2 pages, plus an itemized budget',
  documentName: DOCUMENT_NAME,
  ...(GUIDE_FUNDING_LABEL ? { fundingLabel: GUIDE_FUNDING_LABEL } : {}),
  starter: [
    `I’m writing a ${DOCUMENT_NAME} for the ${CALL_NAME} call.`,
    'Award: [rodent replication, Tetrahymena replication, or the reserve]',
    'My study: [the question, design, controls, primary outcome and sample size]',
    'What the results would mean: [what would support, weaken or leave the claim unresolved]',
    'My team and lab: [who would do it, existing resources, approvals]',
    'Timeline and budget: [a realistic start date and an itemized budget]',
  ].join('\n\n'),
  pageHref: '/epothilone',
};

/* Giving -------------------------------------------------------------------- */

/** The contribute panel's words, opened by the fund button. */
export const FUND_PANEL: FundPanelCopy = {
  headerTitle: FUND_LABEL,
  successTitle: 'You put {amount} toward the research',
  successText: 'Thank you for backing the work under this call.',
  ...(TAX_LINE ? { taxLine: TAX_LINE } : {}),
};

/** "Talk to us" shows only on a raise; this page is not one. */
export const TALK = {
  title: 'Talk to us',
  text: '',
  button: 'Book a call',
};

/* The call in detail -------------------------------------------------------- */

/**
 * The call's own sections, shortened, for someone about to apply: closed
 * until opened, like the FAQs under them. Nothing here is the page's own
 * claim. A string is a paragraph; a list of strings is a bulleted list.
 */
export interface Detail {
  title: string;
  body: (string | string[])[];
}

export const DETAILS_TITLE = 'The call in detail';

export const DETAILS: Detail[] = [
  {
    title: 'What an award covers',
    body: [
      'Each award is a charitable gift, so it carries the recipient institution’s gift fee rather than a sponsored-project indirect cost rate.',
      'Awards assume access to existing equipment, facilities and qualified supervision. They are fund ceilings, not full-cost laboratory quotations: identify institutional contributions and show that the study is informative at the requested price. Major equipment purchases are outside this round.',
      'The reserve can supplement an experimental award or fund a separate small project. It is a single US$3,000 allocation, not an allowance for every optional addition, and need not be spent if no suitable proposal is received.',
    ],
  },
  {
    title: 'Eligibility and independence',
    body: [
      'Researchers at accredited universities, colleges or academically affiliated research hospitals may apply. A faculty principal investigator must take institutional responsibility. Student-led projects are welcome under qualified supervision.',
      'Preference goes to laboratories independent of the original studies. Original authors may clarify methods before preregistration; funded teams must independently collect, score, analyze and report their data. Disclose relevant collaborations and competing interests. Separate laboratories for the two experimental awards are preferred, although a team may apply for either or both.',
      'Animal work requires an established institutional facility, trained personnel, veterinary support, suitable anesthetic monitoring, and ethics approval before work begins. Cell studies require appropriate facilities and institutional procedures for handling volatile anesthetics.',
    ],
  },
  {
    title: 'Award 1, rodent replication: design',
    body: [
      'Proposals must include randomized concurrent treatment and vehicle controls, blinded outcome assessment, and prespecified outcome definitions. The rest are recommendations; justified alternatives that address the same sources of bias are welcome.',
      [
        'Randomized concurrent controls: epothilone B or matched vehicle, with matched anesthesia schedules and randomized testing order. A before-and-after comparison alone is insufficient. Avoid crossover designs unless drug persistence and washout are convincingly resolved.',
        'Blinded assessment: conceal allocation from assessors and score blind, preferably from video, with prespecified definitions of loss and recovery of righting.',
        'A defined primary comparison: preregister one treatment-versus-vehicle comparison. For direct replication, prioritize induction latency at the published post-treatment time point, and report an effect size and confidence interval.',
        'Exposure and physiology: measure delivered chamber anesthetic concentration with calibrated equipment. Monitor temperature, weight change, breathing, and baseline activity or motor function, near the primary test as well as during follow-up.',
        'Induction versus sensitivity: explain how the design tells slower induction from reduced sensitivity after adequate equilibration. An equilibrated concentration-response assessment is a particularly useful extension when feasible.',
        'Sample size and analysis: give the animals per group, the variability assumptions and their source, and the expected precision or power. For a comparable mixed-sex mouse replication, include a planning scenario around an 18 to 20 second difference in changes.',
        'Species, sex and age: justify the species, strain, age range and sex composition. A mouse replication should include females or explain an alternative; a focused female-only mouse study is eligible if its scope is explicit.',
      ],
    ],
  },
  {
    title: 'Award 1: useful additions',
    body: [
      'EEG, blood-gas measurements at a relevant time, or a validated brain microtubule-stability assay may materially improve interpretation. Include an addition only if it is already practical and does not undermine the core study’s sample size or timing. The reserve can support one particularly useful addition.',
      'EEG helps relate behavior to brain state. A microtubule assay tests biological action at the relevant time. Neither measure alone establishes a complete mechanism of consciousness.',
    ],
  },
  {
    title: 'Award 2, Tetrahymena replication: design',
    body: [
      'These are recommendations; justified alternatives that address the same sources of bias are welcome. A focused replication without an additional mechanistic experiment is welcome.',
      [
        'Four matched conditions: vehicle alone, epothilone B alone, isoflurane with vehicle, and isoflurane with epothilone B. The primary comparison tests whether the drug changes anesthetic-induced slowing, accounting for any baseline effect on swimming.',
        'Randomization, blinding and tracking: randomize sample order and analyze video blind, with prespecified settings and exclusions. Tell intact cells from debris by appearance or another validated method, so that slow or immobile cells are not discarded for their speed alone. Include a sensitivity analysis using the published 20 µm/s cutoff.',
        'Controlled exposure and timing: prespecify the epothilone incubation period and anesthetic concentration, match vehicle and carrier-gas exposure across conditions, and record and standardize the delay between chamber removal and imaging. Include a simple viability check and recovery assessment.',
        'Independent replication: use independently prepared cultures across experimental days and analyze culture-level effects. Individual cell tracks from one culture are not independent biological replicates.',
        'Optional improvement: measurements immediately after exposure, or imaging during controlled exposure where already practical. A small concentration-response series or an independent microtubule-related measurement is also welcome.',
      ],
      'Swimming is a cellular motility endpoint. A replicated effect would support a reproducible drug-anesthetic interaction in this preparation; its molecular cause, or implications for mammalian consciousness, would need further evidence.',
    ],
  },
  {
    title: 'The reserve: one informative addition',
    body: [
      'Up to US$3,000 in total, allocated on scientific value and feasibility. Request it as a separately priced option or a short standalone proposal.',
      'A brain microtubule-stability assay linked to the rodent experiment is preferred where the laboratory already has a validated method and can provide appropriate controls within this budget. Identify the incremental costs, the tissue-processing requirements and what the assay can establish; sampling should match the relevant drug time point. A stability marker does not by itself establish binding-site occupancy or causal mediation.',
      'A particularly strong alternative may receive it instead: a second laboratory’s Tetrahymena replication, a focused cellular specificity experiment, relevant physiological measurements, or an independent audit of the original animal-level data. One use will be selected.',
      'For a data audit: describe your raw-data access. Reproduce estimates, check pairing and within-animal dependence, examine session order and time, and assess prespecified sensitivity analyses. Publish code and a concise report. Register the plan before analysis and disclose prior data access.',
    ],
  },
  {
    title: 'Preregistration and public outputs',
    body: [
      'Before collecting data for the registered hypothesis test, publish a timestamped protocol on ResearchHub, OSF or an equivalent public platform: hypotheses, primary comparisons, doses and time points, sample-size rationale, controls, randomization and blinding, exclusions, stopping rules and analysis. ResearchHub’s Registered Report process is an available route.',
      'The call hopes each project will release:',
      [
        'A short report or preprint with effect sizes, uncertainty, deviations, exclusions and relevant adverse events, regardless of the result.',
        'The underlying animal- or culture-level data, a data dictionary and the analysis code.',
        'Scoring records and videos where institutionally permitted, and enough source material to reproduce cell-tracking measurements.',
        'A ResearchHub post linking the protocol, data, code and report.',
      ],
      'Preregistration, ethics approvals and reporting regardless of outcome weigh in selection; they are not conditions of the gift. Journal acceptance is not a condition of completion or payment.',
    ],
  },
  {
    title: 'Application and selection',
    body: [
      'Aim for two pages plus an itemized budget; a brief methods appendix is welcome. Identify the award, and price reserve-funded options separately. Confirm before award that the institution will accept a gift for this purpose.',
      'Budgets should distinguish requested funding from existing institutional support, including equipment and personnel time. Rodent proposals should identify the strain, animal source, and purchase or breeding costs, supported by a current supplier quote or institutional estimate.',
      'State in advance what results would support, weaken or leave unresolved the claim being tested, including what effect size would be scientifically meaningful. Specify drug stock concentration, dilution steps, final vehicle composition and administered volume where applicable.',
      'Selection emphasizes scientific informativeness, independence, relevant experience, feasibility and open outputs. Proposals challenging or supporting the original interpretation are equally welcome. A low price alone is insufficient.',
    ],
  },
  {
    title: 'Schedule and disbursement',
    body: [
      'Applications: an initial 30-day window, with early decisions targeted after 14 days and the rest about one to two weeks later. Later proposals may be considered if funds remain. Propose a realistic start date that accounts for approvals, procurement and academic schedules.',
      'Indicative reporting targets: Tetrahymena 6 to 8 weeks from study initiation; rodents 12 to 16 weeks after approvals and initiation; audits 4 to 6 weeks after data receipt. Longer schedules with a brief justification are welcome. These are indicative, not commitments.',
      'Each award is made as a charitable gift to the recipient institution in support of the named investigator’s research, and is transferred in full once the institution confirms it will accept the gift on that basis. Disbursement is not conditioned on starting or completing the study, on delivering data or reports, or on reaching any particular result.',
    ],
  },
];

/* FAQs ---------------------------------------------------------------------- */

export interface Faq {
  q: string;
  /**
   * One or two sentences; a condition the call sets may take a third. Where
   * an answer contains `APPLY_LABEL`, the page makes those words do what the
   * button does.
   */
  a: string;
}

export const FAQ: Faq[] = [
  {
    q: 'How do I apply?',
    a: `Click ${APPLY_LABEL} and draft it with the AI assistant. Proposals are submitted through this call on ResearchHub.`,
  },
  {
    q: 'Who can apply?',
    a: 'Researchers at accredited universities, colleges or academically affiliated research hospitals, with a faculty principal investigator taking institutional responsibility. Student-led projects are welcome under qualified supervision. Preference goes to laboratories independent of the original studies.',
  },
  {
    q: 'Is there a deadline?',
    a: 'There is an initial 30-day window, with early decisions targeted after 14 days. Later proposals may be considered if funds remain.',
  },
  {
    q: 'How are decisions made?',
    a: 'On scientific informativeness, independence, relevant experience, feasibility and open outputs; a low price alone is insufficient. A useful result may be positive, negative or inconclusive, and proposals that challenge the original interpretation are as welcome as those that support it.',
  },
  {
    q: 'Does this test a theory of consciousness?',
    a: 'Not by itself. The aim is to clarify reproducibility and mechanism, and claims about consciousness must remain proportionate to the measurements.',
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

/** The four studies the row rests on, checked against PubMed on 2026-11-30. */
export const REFERENCES: Reference[] = [
  {
    key: 'khan2024',
    label:
      'Khan S, Huang Y, Timuçin D, et al. Microtubule-stabilizer epothilone B delays anesthetic-induced unconsciousness in rats. eNeuro 11(8), 2024.',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11363512/',
  },
  {
    key: 'huang2026',
    label:
      'Huang Y, Qiu Z, Yu X, et al. Brain-penetrant microtubule-stabilizer epothilone B delays isoflurane-induced unconsciousness in mice. Neuropharmacology 287, 110834, 2026.',
    url: 'https://pubmed.ncbi.nlm.nih.gov/41519196/',
  },
  {
    key: 'yu2026',
    label:
      'Yu X, Qiu Z, Nashrah F, et al. Microtubule-stabilizer epothilone B counteracts anesthetic-induced slowed swimming in Tetrahymena pyriformis. Experimental Cell Research 457, 114938, 2026.',
    url: 'https://pubmed.ncbi.nlm.nih.gov/41663006/',
  },
  {
    key: 'li2025',
    label:
      'Li N, You Z, Ren Y, et al. Microtubule-modulating drugs alter sensitivity to isoflurane in mice. BMC Anesthesiology 25, 109, 2025.',
    url: 'https://doi.org/10.1186/s12871-025-02956-9',
  },
];
