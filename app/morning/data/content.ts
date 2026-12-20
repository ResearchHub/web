import type { RfpGuide } from '@/components/AIMode/rfpGuide';
import type { FundPanelCopy } from '@/components/RfpLanding/LiveRfpActions';
import { TAX_LINE } from './rfp';

// Study requirements and figures checked against ResearchHub post 34081 on 2026-12-20.
export interface Headline {
  text: string;
  emphasis: string;
}
export const CALL_NAME = 'Morning hand movement';
export const CALL_FROM = 'RHEUMAI';
export const DOCUMENT_NAME = 'proposal';
export const DOCUMENT_PLURAL = 'proposals';
export const APPLY_LABEL = 'Submit a proposal';
export const APPLY_SHORT = 'Apply';
export const FUND_LABEL = 'Fund the research';
export const FUND_SHORT = 'Fund';
export const APPLY_SOON = 'Proposals open soon.';
export const HOW_TO_APPLY_ID = 'how-to-apply';

export const HERO = {
  text: 'Can patients be their own',
  emphasis: 'controls?',
  lead: 'Morning stiffness varies in rheumatoid arthritis. Test whether a phone can reliably track changes in one person’s hand movement from day to day.',
};

export interface Idea {
  id: string;
  figure?: string;
  name: string;
  says: string;
  line?: string;
}
export const IDEAS_HEAD = { text: 'What changes between', emphasis: 'visits?' };
export const IDEA_LINE_LABEL: string | null = null;
export const IDEAS: Idea[] = [
  {
    id: 'visits',
    name: 'Visits miss daily changes',
    says: 'A clinic visit captures one morning. It can miss how much hand stiffness varies at home.',
  },
  {
    id: 'baseline',
    name: 'Everyone has a baseline',
    says: 'A slow movement might be typical for one person. For someone else, it might be a change from yesterday.',
  },
  {
    id: 'phone',
    name: 'A phone can sense motion',
    says: 'A browser can read a phone’s accelerometer. Can people repeat the same task reliably at home?',
  },
  {
    id: 'compare',
    name: 'Compare mornings',
    says: 'Once the measurement proves reliable, test whether people move more slowly on mornings when their hands feel stiffer than usual.',
  },
];

export interface Item {
  n: number;
  title: string;
  text: string;
  lines: { label: string; text: string }[];
}
export const ITEMS_HEAD = { text: 'Design a 28-day', emphasis: 'pilot.' };
export const ITEMS_LEAD =
  'Follow participants at one site without changing their usual care. Test feasibility and repeatability before interpreting any link with symptoms.';
export const ITEMS: Item[] = [
  {
    n: 1,
    title: 'Recruit about 40 adults',
    text: 'Seek ethics approval and informed consent before enrollment. Include adults with rheumatoid arthritis confirmed by a rheumatologist and current or recent morning hand stiffness. Log device compatibility and permission failures before and after enrollment to identify barriers to participation.',
    lines: [],
  },
  {
    n: 2,
    title: 'Set the task before enrollment',
    text: 'Define a safe seated posture, which hand to use, grip, phone position, instructions and timing after waking. In a browser, record five seconds of stillness followed by 30 seconds of hand movement. At onboarding, supervise two attempts with a short rest between them.',
    lines: [],
  },
  {
    n: 3,
    title: 'Measure how often the hand moves',
    text: 'Use movement frequency over the 30 seconds as the primary measure. Before enrollment, run bench tests and lock the algorithm, minimum sampling rate and signal quality rules. Treat peak acceleration and other features as exploratory.',
    lines: [],
  },
  {
    n: 4,
    title: 'Record each morning at home',
    text: 'Use the same hand and phone whenever possible. Record stiffness and hand pain separately on scales from 0 to 10, how long stiffness lasts, time since waking, recent medication timing and any change of device.',
    lines: [],
  },
  {
    n: 5,
    title: 'Count valid mornings',
    text: 'What share of everyone enrolled completes at least 20 valid mornings out of 28? Keep withdrawals in the denominator and count missed and technically invalid sessions against the full 28 days. Give reasons for missing data and a 95% Wilson confidence interval.',
    lines: [],
  },
  {
    n: 6,
    title: 'Check whether the readings agree',
    text: 'Use the two supervised attempts to estimate the absolute-agreement intraclass correlation coefficient and measurement error within each person. Give confidence intervals for both. Report signal failures and device differences, checking compatibility before pooling readings.',
    lines: [],
  },
  {
    n: 7,
    title: 'Compare each person with their usual rate',
    text: 'Fit a mixed-effects model of daily movement frequency with a participant intercept. Center stiffness ratings on each person’s mean to separate changes within people from differences between people. Check sensitivity to hand pain, timing and device changes. Report effect estimates and confidence intervals without filling in missing sessions.',
    lines: [],
  },
  {
    n: 8,
    title: 'Protect participants and share the methods',
    text: 'Compute features on the phone where feasible. Send only study-coded features to an approved repository with consent. Keep no raw motion traces by default. The site must hold the linkage key separately and define procedures for access, retention and withdrawal.',
    lines: [],
  },
];
export const ITEMS_CLOSE = {
  title: 'Could your site run the pilot?',
  text: 'Propose how you would test the task and decide whether a larger study is warranted.',
};
export const APPLY_HEAD = { text: 'How to', emphasis: 'apply.' };
export const APPLY_LEAD =
  'Submit a proposal for a prospective observational study with an itemized budget.';
export const APPLY_PARTS = [
  {
    title: 'Describe the pilot',
    text: 'Explain recruitment, supervised practice, safety rules and daily measurements.',
  },
  {
    title: 'Plan the analysis',
    text: 'Specify signal checks, repeatability measures and the criteria for moving forward.',
  },
  {
    title: 'Protect the data',
    text: 'Describe consent, privacy safeguards and what you will publish.',
  },
  {
    title: 'Set out the schedule and costs',
    text: 'Use local quotes for each budget item and confirm your institution can receive the funds.',
  },
] as const;
export const TIMELINE_HEAD = { text: 'The proposed six-month', emphasis: 'schedule.' };
export const TIMELINE = [
  {
    title: 'Prepare the task',
    text: 'In months 1 and 2, check the engineering, test accessibility and obtain ethics approval.',
  },
  {
    title: 'Follow participants',
    text: 'In months 3 and 4, recruit participants and follow each for 28 days.',
  },
  {
    title: 'Report the findings',
    text: 'In months 5 and 6, analyze the data and publish the results openly.',
  },
  {
    title: 'Decide whether to continue',
    text: 'By the end of month 6, decide whether to proceed to a larger validation study.',
  },
] as const;

export const PROPOSAL_GUIDE: RfpGuide = {
  summary:
    'Test whether a browser-based phone task reliably measures changes in morning hand movement within adults with rheumatoid arthritis.',
  include: APPLY_PARTS,
  length: 'Length unspecified',
  documentName: DOCUMENT_NAME,
  starter: [
    'I’m applying for the morning hand movement pilot.',
    'My site and study plan — [participants, protocol and safety]',
    'Measurements — [feasibility, repeatability and within-person analysis]',
    'Data plan — [privacy and open reporting]',
    'Timeline and itemized budget — [local quotes and institutional eligibility]',
  ].join('\n\n'),
  pageHref: '/morning',
};
export const FUND_PANEL: FundPanelCopy = {
  headerTitle: FUND_LABEL,
  successTitle: 'You put {amount} toward the research',
  successText: 'Thank you for supporting the morning hand movement study.',
  ...(TAX_LINE ? { taxLine: TAX_LINE } : {}),
};
export const TALK = {
  title: 'Talk to us',
  text: 'Discuss the pilot with ResearchHub.',
  button: 'Book a call',
};
export const FAQ = [
  {
    q: 'How do I apply?',
    a: `Choose “${APPLY_LABEL}” to open the ResearchHub workspace with the study requirements beside your draft.`,
  },
  {
    q: 'Why test this at home?',
    a: 'Earlier lab studies measured mechanical stiffness in the knuckles, and smartphone studies examined wrist function. Neither validates this browser task at home.',
  },
  {
    q: 'When should someone stop?',
    a: 'Set clear rules to stop if pain worsens or the grip becomes unsafe. Give participants a way to skip assessment when they cannot safely complete the task.',
  },
  {
    q: 'Does slower movement mean inflammation?',
    a: 'Pain, fatigue, technique and the phone itself can also slow a reading. Use available clinical disease activity at baseline and follow-up only for context, and never guide care with unvalidated composite scores or scoring bands.',
  },
  {
    q: 'What falls outside the pilot?',
    a: 'Funding covers measurement validation and feasibility only. Exclude commercial product development, diagnostic claims and flare prediction, and do not optimize a classifier or choose a diagnostic cutoff.',
  },
  {
    q: 'When might a larger study go ahead?',
    a: 'The provisional criterion is that at least 75% of participants reach 20 valid mornings, with no common unresolved safety or technical failure.',
  },
  {
    q: 'What data can we share?',
    a: 'Exclude names, contact details, audio, video and location from the research dataset. Publish the frozen protocol, feature extraction version, analysis code, data dictionary and aggregate results, including negative findings. Never publish identifiable records or individual motion traces.',
  },
  {
    q: 'Which costs are eligible?',
    a: 'Include staff time for engineering and device checks, coordination of recruitment, training and follow-up, eligible participant reimbursement and loan devices. Secure data handling, statistical analysis, open reporting and reproducibility materials also qualify.',
  },
];
export interface Reference {
  key?: string;
  label: string;
  url?: string;
}
export const REFERENCES: Reference[] = [];
