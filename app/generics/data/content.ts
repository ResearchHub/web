import type { RfpGuide } from '@/components/AIMode/rfpGuide';
import type { FundPanelCopy } from '@/components/RfpLanding/LiveRfpActions';
import { formatUsdShort } from '@/components/RfpLanding/liveRfp';
import { RAISE, TAX_LINE } from './rfp';

/**
 * The page's own words. No call text exists yet: ResearchHub is making the
 * case itself, from the requester's one-line brief (2026-11-30): "Clinical
 * trials on compounds where the patent has expired (rapamycin) - probably
 * 10 more compounds there. ($10M-$20M for phase 1)".
 *
 * Written 2026-11-30. Every figure carries its source (`[[key]]`), and each
 * was checked that day against the source itself: the PubMed abstract for
 * the papers, the article for NPR, the manual for the USPTO, and the
 * registry record for the ambroxol trial. The FDA's page on off-label use
 * was read on 2026-12-21.
 *
 * Whose choices these are, for the requester to confirm or change:
 * - The scope ("any drug whose patent has expired, tested for a new use")
 *   is the page's reading of the brief. The headline is the requester's own
 *   sentence (2026-12-01): "We want to test drugs whose patents have
 *   expired".
 * - The eleven drugs are the page's selection: each is long off patent and
 *   has published evidence for a new use. The brief names only rapamycin.
 * - "$10 million to $20 million for a phase 1" is the requester's estimate,
 *   stated once, in a FAQ, as an estimate.
 * - The parts of an application, its length, and how decisions are made
 *   (the last taken from /audit, another call ResearchHub runs itself) are
 *   defaults: no call has set them.
 *
 * Hedges are kept: where the evidence is from mice, from health records or
 * from one small trial, the item says so, and each says what is not known.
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
export const CALL_NAME = 'Off-patent drug trials';

/**
 * Who the call is from, as it reads after "A request for proposals from":
 * no funder is named yet, so this follows /consciousness and /audit.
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
export const FUND_LABEL = 'Fund the trials';
export const FUND_SHORT = 'Fund';

/** What the apply button says before the RFP is live. */
export const APPLY_SOON = 'Proposals open soon.';

/** The anchor of the "How to apply" section. */
export const HOW_TO_APPLY_ID = 'how-to-apply';

/* Hero ---------------------------------------------------------------------- */

/**
 * Six words, and one paragraph of three short sentences. A sentence
 * anywhere in this file carries its source as `[[key]]`, the `key` of an
 * entry in `REFERENCES`; the page turns it into that reference's number.
 */
export const HERO: Headline & { lead: string } = {
  text: 'Test the drugs whose patents have',
  emphasis: 'expired.',
  lead: 'When a drug’s patent expires, companies have little reason to pay to test it for a new use. In 2009 rapamycin made old mice live longer[[harrison2009]]; nobody knows yet if it does the same for people. This call funds those trials.',
};

/* The row: why the trials do not happen -------------------------------------- */

export interface Idea {
  /** Names its icon (`IdeaIcon`). */
  id: string;
  /** A figure shown large in place of the idea's number; not used on this page. */
  figure?: string;
  /** A plain name, three to five words. */
  name: string;
  /** One or two short sentences. */
  says: string;
  /** One labelled line under it; not used on this page. */
  line?: string;
}

export const IDEAS_HEAD: Headline = { text: 'Why nobody tests an old', emphasis: 'drug.' };

/** The label of each idea's extra line; none here. */
export const IDEA_LINE_LABEL: string | null = null;

/**
 * Four reasons, and nothing else: each name answers the headline's question
 * ("nobody tests an old drug because ..."), its text proves the name, and
 * its icon is a picture of the name. What follows from nobody testing (the
 * trials still waiting for money) belongs with the drugs, not here.
 */
export const IDEAS: Idea[] = [
  {
    id: 'patent-ends',
    name: 'Its patent has run out',
    says: 'A patent gives one company twenty years from filing to sell a drug alone[[uspto]]. After that anyone may make it, so no one company has much reason to study it.',
  },
  {
    id: 'costs-millions',
    name: 'A trial costs millions',
    says: 'The trials that win a drug its approval cost a median of $19 million each[[moore]]. A company needs a way to earn that back.',
  },
  {
    id: 'no-return',
    name: 'Whoever pays cannot earn it back',
    says: 'If the trial works, every maker of the pill can sell more of it, not only the one that paid.',
  },
  {
    id: 'prescribed-anyway',
    name: 'Doctors can prescribe it anyway',
    says: 'Once a drug is approved for one use, US doctors may generally prescribe it for others[[fda]]. Nobody has to run the trial first.',
  },
];

/* The list: the drugs, one row and one picture each ------------------------- */

export interface Item {
  /** Its number in the list, which names its picture (`ItemPicture`). */
  n: number;
  /** The drug and the new use, eight words or fewer. */
  title: string;
  /** The evidence so far, with its source: about 40 words. */
  text: string;
  /** Two labelled lines, the same two labels on every item. */
  lines: { label: string; text: string }[];
}

export const ITEMS_HEAD: Headline = {
  text: 'Old drugs with something left to',
  emphasis: 'prove.',
};

export const ITEMS_LEAD: string | null =
  'Each is off patent and has early evidence for a new use. None of this is medical advice: the trials that would settle it have not been run.';

const MADE_FOR = 'Made for';
const NOT_KNOWN = 'Not yet known';

export const ITEMS: Item[] = [
  {
    n: 1,
    title: 'Rapamycin, against ageing',
    text: 'Found in soil from Easter Island[[sehgal]]. Given to mice late in life, it raised the age that one in ten reached by 9% in males and 14% in females[[harrison2009]]. In older adults, a year of weekly low doses was safe but missed its main goal[[pearl]].',
    lines: [
      { label: MADE_FOR, text: 'Keeping a transplanted kidney from being rejected.' },
      { label: NOT_KNOWN, text: 'Whether it slows ageing in people, and at what dose.' },
    ],
  },
  {
    n: 2,
    title: 'Metformin, against ageing',
    text: 'In UK health records, people with diabetes who started on metformin outlived matched people without diabetes[[bannister]]. Records cannot show that the drug was the cause. A six-year trial in 3,000 people could, but in 2024 it was still looking for its money[[npr]].',
    lines: [
      { label: MADE_FOR, text: 'Type 2 diabetes.' },
      {
        label: NOT_KNOWN,
        text: 'Whether it delays the diseases of old age in people without diabetes.',
      },
    ],
  },
  {
    n: 3,
    title: 'Acarbose, against ageing',
    text: 'In mice it raised median lifespan by 22% in males and 5% in females[[harrison2014]]. It works in the gut, slowing the breakdown of starch into sugar.',
    lines: [
      { label: MADE_FOR, text: 'Type 2 diabetes.' },
      { label: NOT_KNOWN, text: 'Whether any of it carries over to people.' },
    ],
  },
  {
    n: 4,
    title: 'Zoledronate, for more than bones',
    text: 'One infusion a year after a broken hip cut new fractures by 35%. Deaths from any cause fell by 28% as well[[lyles]].',
    lines: [
      { label: MADE_FOR, text: 'Thinning bones.' },
      {
        label: NOT_KNOWN,
        text: 'Why fewer people died, and whether it would help people who have not broken a bone.',
      },
    ],
  },
  {
    n: 5,
    title: 'Lithium, against Alzheimer’s',
    text: 'In 61 older adults with early memory loss, those on a low dose held steady for two years while the placebo group declined[[forlenza]]. In mice, one lithium salt prevented memory loss[[aron]].',
    lines: [
      { label: MADE_FOR, text: 'Bipolar disorder.' },
      {
        label: NOT_KNOWN,
        text: 'Whether it prevents or slows Alzheimer’s in people, and in which form and dose.',
      },
    ],
  },
  {
    n: 6,
    title: 'Ketamine, for depression',
    text: 'Injected twice a week for four weeks, with the dose adjusted, generic ketamine brought remission to 19.6% of people with hard-to-treat depression, against 2% on a comparison drug[[loo]].',
    lines: [
      { label: MADE_FOR, text: 'Anaesthesia.' },
      { label: NOT_KNOWN, text: 'How long the effect lasts, and what repeated courses do.' },
    ],
  },
  {
    n: 7,
    title: 'Ambroxol, for Parkinson’s',
    text: 'A cough medicine. In 17 people with Parkinson’s it reached the fluid around the brain and raised the level of an enzyme linked to the disease[[mullin]]. A phase 3 trial in 330 people, run by a university, began in 2025[[aspro]].',
    lines: [
      { label: MADE_FOR, text: 'Loosening mucus in a cough.' },
      { label: NOT_KNOWN, text: 'Whether it slows the disease.' },
    ],
  },
  {
    n: 8,
    title: 'Verapamil, for type 1 diabetes',
    text: 'In 88 children newly diagnosed, a year of verapamil left a marker of their own insulin production 30% higher than placebo did[[clver]].',
    lines: [
      { label: MADE_FOR, text: 'High blood pressure.' },
      { label: NOT_KNOWN, text: 'Whether the gain lasts, and whether it holds in adults.' },
    ],
  },
  {
    n: 9,
    title: 'Terazosin, for Parkinson’s',
    text: 'In Danish and US records, men on terazosin or two related drugs developed Parkinson’s 12% to 37% less often than men on another prostate drug[[simmering]]. A later study read the same gap as harm from the other drug[[sasane]].',
    lines: [
      { label: MADE_FOR, text: 'An enlarged prostate.' },
      { label: NOT_KNOWN, text: 'Which reading is right. Only a trial can tell.' },
    ],
  },
  {
    n: 10,
    title: 'Pramipexole, for depression',
    text: 'Added to an antidepressant for 150 people whom other treatments had not helped, it eased symptoms more than placebo at twelve weeks. One in five stopped it because of side effects[[paxd]].',
    lines: [
      { label: MADE_FOR, text: 'Parkinson’s disease.' },
      { label: NOT_KNOWN, text: 'How it compares with the treatments already in use.' },
    ],
  },
  {
    n: 11,
    title: 'Low-dose tamoxifen, to prevent breast cancer',
    text: 'At 5 mg a day for three years, it cut later breast cancers by 42% over ten years in 500 women treated for a pre-cancer[[tam01]].',
    lines: [
      { label: MADE_FOR, text: 'Treating breast cancer, at a higher dose.' },
      {
        label: NOT_KNOWN,
        text: 'How the low dose compares with the full one: it was tested against placebo.',
      },
    ],
  },
];

/** The invitation that closes the list, above the apply button. */
export const ITEMS_CLOSE = {
  title: 'Or name another.',
  text: 'Any drug whose patent has expired, with a reason to think it does more than it is sold for.',
};

/* How to apply -------------------------------------------------------------- */

export const APPLY_HEAD: Headline = { text: 'How to', emphasis: 'apply.' };

/** One or two short sentences on what is asked for and how long it is. */
export const APPLY_LEAD = 'Send a short proposal. About two pages is enough to start.';

/** How long, for the mark on the sheet. */
export const APPLY_LENGTH = '2 pages';

/** The parts of an application, each one thing to do. */
export const APPLY_PARTS = [
  {
    title: 'Name the drug and the new use',
    text: 'Which off-patent compound, for what, and the evidence that points there.',
  },
  {
    title: 'Describe the trial',
    text: 'Who would take it, at what dose, for how long, and what you would measure.',
  },
  {
    title: 'Introduce your team',
    text: 'Who would run it, where, and which approvals you have or need.',
  },
  {
    title: 'Give a timeline and cost',
    text: 'A rough schedule and a total, phase by phase.',
  },
] as const;

/* What happens next --------------------------------------------------------- */

export const TIMELINE_HEAD: Headline = { text: 'What happens', emphasis: 'next.' };

/**
 * From applying to a funded trial, in order: four steps, each with a small
 * picture (`TimelineIcon`). How ResearchHub runs its own calls, as /audit
 * states it; no dates.
 */
export const TIMELINE = [
  {
    title: 'You submit',
    text: 'Your proposal is published on ResearchHub, where anyone can read it.',
  },
  { title: 'It is reviewed', text: 'Peer reviewers assess it in the open.' },
  {
    title: 'A decision',
    text: 'The ResearchHub Foundation picks which trials to fund, guided by those reviews.',
  },
  { title: 'The trial is funded', text: 'The money is released and the trial can begin.' },
] as const;

/* Applying, in the workspace ------------------------------------------------ */

/** One or two sentences on what the call is after, for the top of the guide. */
export const GUIDE_SUMMARY =
  'Clinical trials of drugs whose patents have expired, tested for a new use that no company has a reason to pay for. Rapamycin is the lead example.';

/** What the call offers: its goal, since the grant's own amount reads as money in hand. */
export const GUIDE_FUNDING_LABEL: string | null = RAISE
  ? `${formatUsdShort(RAISE.goalUsd)} goal`
  : null;

export const PROPOSAL_GUIDE: RfpGuide = {
  summary: GUIDE_SUMMARY,
  include: APPLY_PARTS.map((p) => ({ title: p.title, text: p.text })),
  length: 'about 2 pages',
  documentName: DOCUMENT_NAME,
  ...(GUIDE_FUNDING_LABEL ? { fundingLabel: GUIDE_FUNDING_LABEL } : {}),
  starter: [
    `I’m writing a ${DOCUMENT_NAME} for the ${CALL_NAME} call.`,
    'The drug and the new use: [which off-patent compound, for what, and the evidence so far]',
    'The trial: [who would take it, the dose, how long, and what you would measure]',
    'My team: [who would run it, where, and which approvals you have or need]',
    'Timeline and cost: [a rough schedule and total, phase by phase]',
  ].join('\n\n'),
  pageHref: '/generics',
};

/* Giving -------------------------------------------------------------------- */

/** The contribute panel's words, opened by the fund button. */
export const FUND_PANEL: FundPanelCopy = {
  headerTitle: FUND_LABEL,
  successTitle: 'You put {amount} toward the trials',
  successText: 'Thank you for backing trials of off-patent drugs.',
  ...(TAX_LINE ? { taxLine: TAX_LINE } : {}),
};

/** "Talk to us": shown once `TALK_TO_TEAM` holds a booking link. */
export const TALK = {
  title: 'Talk to us',
  text: 'For a larger gift, or a question about how the money is used.',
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
 * Only the questions the brief or ResearchHub's own practice answers. Who
 * may apply, the deadline and the award size are not set yet, so those
 * questions are left out until a call sets them.
 */
export const FAQ: Faq[] = [
  {
    q: 'How do I apply?',
    a: `Click ${APPLY_LABEL} and draft it with the AI assistant: about two pages on the drug, the trial, your team and the cost. Proposals are published on ResearchHub.`,
  },
  {
    q: 'Which drugs count?',
    a: 'Any compound whose patent has expired, where there is evidence it may do more than it is sold for. Rapamycin is the example; the list on this page is a start, not a limit.',
  },
  {
    q: 'What does a trial cost?',
    a: 'ResearchHub expects a phase 1 trial to cost between $10 million and $20 million. That is an estimate, and a proposal should give its own.',
  },
  {
    q: 'Why would an approved drug need another trial?',
    a: 'Approval covers one use. A doctor may prescribe a drug for another, but without a trial no one knows whether it works there, at what dose, or for whom.',
  },
  {
    q: 'How are decisions made?',
    a: 'Proposals are published on ResearchHub and peer reviewed in the open. The ResearchHub Foundation picks which to fund, guided by those reviews.',
  },
  {
    q: 'Should I take any of these drugs?',
    a: 'Not on the strength of this page. Every lead here is early, several come from mice or from health records, and every drug has side effects. That is why the trials are needed.',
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
    key: 'harrison2009',
    label:
      'Harrison et al., “Rapamycin fed late in life extends lifespan in genetically heterogeneous mice”, Nature, 2009',
    url: 'https://doi.org/10.1038/nature08221',
  },
  {
    key: 'uspto',
    label:
      'US Patent and Trademark Office, Manual of Patent Examining Procedure, §2701 “Patent Term” (35 U.S.C. 154)',
    url: 'https://www.uspto.gov/web/offices/pac/mpep/s2701.html',
  },
  {
    key: 'moore',
    label:
      'Moore et al., “Estimated Costs of Pivotal Trials for Novel Therapeutic Agents Approved by the US Food and Drug Administration, 2015-2016”, JAMA Internal Medicine, 2018',
    url: 'https://doi.org/10.1001/jamainternmed.2018.3931',
  },
  {
    key: 'fda',
    label:
      'US Food and Drug Administration, “Understanding Unapproved Use of Approved Drugs ‘Off Label’”, 2018',
    url: 'https://www.fda.gov/patients/learn-about-expanded-access-and-other-treatment-options/understanding-unapproved-use-approved-drugs-label',
  },
  {
    key: 'sehgal',
    label:
      'Sehgal, “Sirolimus: its discovery, biological properties, and mechanism of action”, Transplantation Proceedings, 2003',
    url: 'https://doi.org/10.1016/s0041-1345(03)00211-2',
  },
  {
    key: 'pearl',
    label:
      'Moel et al., “Influence of rapamycin on safety and healthspan metrics after one year: PEARL trial results”, Aging, 2025',
    url: 'https://doi.org/10.18632/aging.206235',
  },
  {
    key: 'bannister',
    label:
      'Bannister et al., “Can people with type 2 diabetes live longer than those without?”, Diabetes, Obesity and Metabolism, 2014',
    url: 'https://doi.org/10.1111/dom.12354',
  },
  {
    key: 'npr',
    label:
      'Aubrey, “A cheap drug may slow down aging. A study will determine if it works”, NPR, 22 April 2024',
    url: 'https://www.npr.org/sections/health-shots/2024/04/22/1245872510/a-cheap-drug-may-slow-down-aging-a-study-will-determine-if-it-works',
  },
  {
    key: 'harrison2014',
    label:
      'Harrison et al., “Acarbose, 17-α-estradiol, and nordihydroguaiaretic acid extend mouse lifespan preferentially in males”, Aging Cell, 2014',
    url: 'https://doi.org/10.1111/acel.12170',
  },
  {
    key: 'lyles',
    label:
      'Lyles et al., “Zoledronic acid and clinical fractures and mortality after hip fracture”, New England Journal of Medicine, 2007',
    url: 'https://doi.org/10.1056/NEJMoa074941',
  },
  {
    key: 'forlenza',
    label:
      'Forlenza et al., “Clinical and biological effects of long-term lithium treatment in older adults with amnestic mild cognitive impairment”, British Journal of Psychiatry, 2019',
    url: 'https://doi.org/10.1192/bjp.2019.76',
  },
  {
    key: 'aron',
    label: 'Aron et al., “Lithium deficiency and the onset of Alzheimer’s disease”, Nature, 2025',
    url: 'https://doi.org/10.1038/s41586-025-09335-x',
  },
  {
    key: 'loo',
    label:
      'Loo et al., “Efficacy and safety of a 4-week course of repeated subcutaneous ketamine injections for treatment-resistant depression (KADS study)”, British Journal of Psychiatry, 2023',
    url: 'https://doi.org/10.1192/bjp.2023.79',
  },
  {
    key: 'mullin',
    label:
      'Mullin et al., “Ambroxol for the Treatment of Patients With Parkinson Disease With and Without Glucocerebrosidase Gene Mutations”, JAMA Neurology, 2020',
    url: 'https://doi.org/10.1001/jamaneurol.2019.4611',
  },
  {
    key: 'aspro',
    label:
      'University College London, “Ambroxol to Slow Progression in Parkinson Disease (ASPro-PD)”, ClinicalTrials.gov NCT05778617',
    url: 'https://clinicaltrials.gov/study/NCT05778617',
  },
  {
    key: 'clver',
    label:
      'Forlenza et al., “Effect of Verapamil on Pancreatic Beta Cell Function in Newly Diagnosed Pediatric Type 1 Diabetes”, JAMA, 2023',
    url: 'https://doi.org/10.1001/jama.2023.2064',
  },
  {
    key: 'simmering',
    label:
      'Simmering et al., “Association of Glycolysis-Enhancing α-1 Blockers With Risk of Developing Parkinson Disease”, JAMA Neurology, 2021',
    url: 'https://doi.org/10.1001/jamaneurol.2020.5157',
  },
  {
    key: 'sasane',
    label:
      'Sasane et al., “Parkinson disease among patients treated for benign prostatic hyperplasia with α1 adrenergic receptor antagonists”, Journal of Clinical Investigation, 2021',
    url: 'https://doi.org/10.1172/JCI145112',
  },
  {
    key: 'paxd',
    label:
      'Browning et al., “Pramipexole augmentation for the acute phase of treatment-resistant, unipolar depression”, Lancet Psychiatry, 2025',
    url: 'https://doi.org/10.1016/S2215-0366(25)00194-4',
  },
  {
    key: 'tam01',
    label:
      'Lazzeroni et al., “Randomized Placebo Controlled Trial of Low-Dose Tamoxifen to Prevent Recurrence in Breast Noninvasive Neoplasia: A 10-Year Follow-Up of TAM-01 Study”, Journal of Clinical Oncology, 2023',
    url: 'https://doi.org/10.1200/JCO.22.02900',
  },
];
