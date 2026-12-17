import type { RfpGuide } from '@/components/AIMode/rfpGuide';
import type { FundPanelCopy } from '@/components/RfpLanding/LiveRfpActions';
import { formatUsd } from '@/components/RfpLanding/liveRfp';
import { TAX_LINE } from './rfp';

// Checked 17 December 2026 against ResearchHub post 34075, Claude Conjecture
// 283 and Anthropic’s grant announcement. The proposed award is the sum of
// the call’s four releases. The balance shown alongside it comes from the post.
export interface Headline {
  text: string;
  emphasis: string;
}

export const CALL_NAME = 'Claude Conjecture 283';
export const DOCUMENT_NAME = 'proposal';
export const DOCUMENT_PLURAL = 'proposals';
export const APPLY_LABEL = 'Submit a proposal';
export const APPLY_SHORT = 'Apply';
export const FUND_LABEL = 'Fund the research';
export const FUND_SHORT = 'Fund';
export const DISCUSS_SHORT = 'Discuss';
export const APPLY_SOON = 'Proposals open soon.';
export const HOW_TO_APPLY_ID = 'how-to-apply';

export const HERO: Headline & { lead: string } = {
  text: 'Test Claude',
  emphasis: 'Conjecture 283.',
  lead: 'Claude spotted a possible gene editor in marine algae. Can an enzyme fused to Fanzor change DNA where Fanzor cuts it? Propose a lab test.',
};

export const IDEAS: { id: string; usd: number; when: string; name: string; says: string }[] = [
  {
    id: 'protocol',
    usd: 10_000,
    when: 'Months 0–1',
    name: 'Register the plan',
    says: 'Before lab work begins, publish the protocol and spell out what would count as success or failure.',
  },
  {
    id: 'protein',
    usd: 25_000,
    when: 'Months 1–3',
    name: 'Look for the protein',
    says: 'Report whether the fused protein exists. If a clear negative ends the study here, the team publishes it and keeps the first $35,000.',
  },
  {
    id: 'cut',
    usd: 45_000,
    when: 'Months 3–6',
    name: 'Check the cut',
    says: 'Report on the purified protein, the identity of its RNA guide and whether it cuts DNA at the matching site.',
  },
  {
    id: 'report',
    usd: 40_000,
    when: 'Months 6–9',
    name: 'Report the outcome',
    says: 'Publish the evidence for or against a second change to the DNA. The final payment depends on filing the report, whatever the outcome.',
  },
];

export const AWARD = formatUsd(IDEAS.reduce((sum, stage) => sum + stage.usd, 0));
export const IDEAS_HEAD: Headline = { text: 'One grant,', emphasis: 'four payments.' };
export const IDEAS_LEAD = `The proposed ${AWARD} matches the cash in one Anthropic grant.[[program]] ResearchHub makes every report, review and payment public, so anyone can see how long an answer took and what it cost.`;

export const ITEMS_HEAD: Headline = { text: 'Did nature build a', emphasis: 'gene editor?' };
export const ITEMS_LEAD =
  'Scientists have built gene editors by joining two enzymes. Claude found six candidates that may already exist in nature.[[catalog]]';
export const ITEMS = [
  {
    n: 1,
    title: 'Is it one protein?',
    text: 'RNA reads span the junction between Fanzor and a second enzyme. Does the cell actually make both parts as a single protein?',
  },
  {
    n: 2,
    title: 'Does the guide pick the spot?',
    text: 'Fanzor normally uses a short piece of RNA as a guide to find a matching stretch of DNA. Does the fused protein still cut where the guide points?',
  },
  {
    n: 3,
    title: 'Does the second enzyme act there too?',
    text: 'The conjecture hinges on whether the second enzyme leaves a chemical change at the same site. A working cutter with an inactive partner would also be worth reporting.',
  },
];

export const ITEMS_CLOSE = {
  title: 'How would you test it?',
  text: 'We favor a close study of one or two candidates. You can propose different milestones if they still answer the question about the second enzyme.',
};

export const APPLY_HEAD: Headline = { text: 'How to', emphasis: 'apply.' };
export const APPLY_LEAD =
  'Submit a proposal of up to four pages on ResearchHub. We review applications as they arrive.';
export const APPLY_PARTS = [
  {
    title: 'Choose your candidates',
    text: 'Explain which questions you’ll address and why you picked these candidates.',
  },
  {
    title: 'Describe your approach',
    text: 'Explain your controls and how you’ll interpret and report a negative result.',
  },
  {
    title: 'Introduce your team',
    text: 'Link to relevant publications and describe your experience.',
  },
  {
    title: 'Budget by milestone',
    text: 'Show what each stage costs, how long it takes and what you’ll publish.',
  },
  {
    title: 'Document biosafety approval',
    text: 'Name the institutional body that approved your work.',
  },
] as const;

export const TIMELINE_HEAD: Headline = { text: 'What happens', emphasis: 'next.' };
export const TIMELINE = [
  {
    title: 'You submit',
    text: 'Proposals are public by default so reviewers can comment early. You can also submit privately.',
  },
  {
    title: 'Experts review',
    text: 'Reviewers receive payment and sign their public reviews. Specialists in RNA-guided enzymes carry the most weight.',
  },
  {
    title: 'A first decision',
    text: 'We’ll make the first decision within three weeks of receiving the first complete proposal.',
  },
  {
    title: 'Funding begins',
    text: 'The team posts its registered plan on ResearchHub to receive the first payment. Each subsequent payment follows a public report.',
  },
] as const;

export const PROPOSAL_GUIDE: RfpGuide = {
  summary:
    'Propose a lab study of whether an enzyme fused to Fanzor changes DNA at the site specified by its RNA guide. The team must publish results either way.',
  include: APPLY_PARTS,
  length: 'up to 4 pages',
  documentName: DOCUMENT_NAME,
  fundingLabel: `${AWARD} proposed award`,
  starter: [
    `I’m writing a proposal for the ${CALL_NAME} call.`,
    ...APPLY_PARTS.map((part) => `${part.title} — [${part.text}]`),
  ].join('\n\n'),
  pageHref: '/fanzor',
};

export const FUND_PANEL: FundPanelCopy = {
  headerTitle: FUND_LABEL,
  successTitle: 'You put {amount} toward the research',
  successText: 'Thank you for backing an open test of Claude Conjecture 283.',
  ...(TAX_LINE ? { taxLine: TAX_LINE } : {}),
};

export const DETAILS = [
  {
    q: 'What evidence is there so far?',
    a: 'Computer models and RNA data point to possible fusions in marine algae and single-celled organisms called cercozoans. Chytrid fungi have a separate set of neighboring genes of interest. We still don’t know whether the second enzyme works.[[catalog]]',
  },
  {
    q: 'What would count as a result?',
    a: 'A clear answer about whether the protein exists stands on its own. If it does, the study must address both cutting and the second enzyme’s activity. The report must identify any chemical change directly, explain what it means for DNA repair and give negative controls equal prominence.',
  },
  {
    q: 'What falls outside this call?',
    a: 'We exclude computational reanalysis alone, isolating or growing the source organisms, improving unvalidated variants, editing human cells and studies that end with cutting alone. We’ll consider mammalian cell work in a later round once we know what the second enzyme does.',
  },
  {
    q: 'What are the biosafety requirements?',
    a: 'Applicants need institutional biosafety approval for recombinant nuclease work. Work must stay in vitro or in microbial expression hosts. Human subjects, human germline work and release of engineered organisms are excluded. Before publishing new nuclease sequences, obtain institutional biosafety committee review and honor any requested delay or redaction.',
  },
  {
    q: 'What must the team share?',
    a: 'Before lab work, register the protocol on ResearchHub, including constructs, guides, controls, analysis and decision criteria. Post progress at least monthly and publish all results on ResearchHub under CC BY within six months of the award, including negative and inconclusive findings. Deposit raw data, images and code publicly, and share plasmids and purified constructs with other labs on request.',
  },
  {
    q: 'How will reviewers score proposals?',
    a: 'Five criteria carry equal weight. Reviewers assess expertise in nuclease biochemistry and protein purification, controls for guide specificity and the second enzyme’s role, a realistic schedule, commitment to publishing a null result and cost efficiency.',
  },
];

export const FAQ = [
  {
    q: 'How do I apply?',
    a: `Choose ${APPLY_LABEL} to open the ResearchHub workspace with the application guide. Ask questions in Discussion so everyone can see the answers.`,
  },
  {
    q: 'Who can apply?',
    a: 'Any capable lab worldwide can apply, including academic, nonprofit, independent, industry and contract labs. You need biosafety approval, but no institutional affiliation.',
  },
  {
    q: 'How many teams will receive funding?',
    a: 'We expect to make one award. If two strong teams have complementary skills, we’ll ask whether they want to split the work.',
  },
  {
    q: 'How long is the grant?',
    a: 'The project runs for nine months from the award. All results must be public within six months, and the final report is due by month nine.',
  },
  {
    q: 'Does the award cover overhead?',
    a: 'The full award goes toward the research. It includes no indirect costs.',
  },
  {
    q: 'Who owns the results?',
    a: 'The team retains all intellectual property. ResearchHub takes no equity, license or rights to future applications.',
  },
  {
    q: 'Can I help fund this study?',
    a: 'Anyone can contribute, even after the award. A co-funder can also pay for a new question as a named milestone.',
  },
  {
    q: 'Is this an Anthropic grant?',
    a: 'This is a separate ResearchHub call. We matched the cash amount to compare costs, speed and openness with Anthropic’s program, which also offers $100,000 in Claude credits.[[program]]',
  },
];

export interface Reference {
  key: string;
  label: string;
  url: string;
}

export const REFERENCES: Reference[] = [
  {
    key: 'program',
    label: 'Anthropic. Claude Conjectures and the grant program. December 17, 2026.',
    url: 'https://www.anthropic.com/conjectures',
  },
  {
    key: 'catalog',
    label: 'Claude Conjectures. No. 283, natural Fanzor–enzyme fusions.',
    url: 'https://conjectures.claude.com/genome-gazing/283',
  },
  {
    key: 'genome',
    label: 'Claude Conjectures. Genome Gazing catalog.',
    url: 'https://conjectures.claude.com/genome-gazing',
  },
];
