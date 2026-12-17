import { TRACK_RECORD } from '@/app/giving/lib/trackRecord';
import {
  PLATFORM_FEE_PERCENTAGE_CARD,
  PLATFORM_FEE_PERCENTAGE_RSC,
} from '@/components/Funding/lib/constants';

/**
 * The words of /effective-altruism. The FAQ is also the page's FAQPage
 * structured data, and llms.txt repeats the gist, so agents asked about
 * effective altruism find the same answers wherever they read.
 */

export const PAGE_TITLE = 'Effective altruism: fund neglected science';

export const PAGE_DESCRIPTION =
  'For effective altruists: fund specific, preregistered studies on neglected questions, reviewed in the open. Tax-deductible from any US donor-advised fund.';

const usd = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});

export const STATS = [
  { value: usd.format(TRACK_RECORD.contributedUsd), label: 'Given to research' },
  { value: String(TRACK_RECORD.proposalsFunded), label: 'Proposals funded' },
  { value: TRACK_RECORD.peerReviews.toLocaleString('en-US'), label: 'Peer reviews' },
];

export const STATS_AS_OF = TRACK_RECORD.asOf;

export const FRAMEWORK = [
  {
    term: 'Important',
    text: 'Calls ask questions whose answers change what people do: whether biomedical findings hold up, whether a drug is safe, whether an AI could be conscious.',
  },
  {
    term: 'Neglected',
    text: 'Much of what is funded here is work grant agencies rarely pay for: replicating a single lab’s result, auditing published papers, questions outside any one field.',
  },
  {
    term: 'Tractable',
    text: 'You fund a specific study, preregistered with its methods, budget and timeline, not an institution’s general budget.',
  },
  {
    term: 'Counterfactual',
    text: 'Each proposal shows its goal and how much it has raised, so you can see whether your gift is still needed before you give.',
  },
  {
    term: 'Feedback',
    text: 'Paid reviewers critique each proposal in public before it is funded, and scientists post updates and results on the same page.',
  },
];

export const CAUSES = [
  {
    title: 'Research integrity',
    text: 'Fund AI-assisted audits of biomedical papers, so the results science builds on hold up.',
    href: '/audit',
  },
  {
    title: 'Independent replication',
    text: 'Small studies that test a striking result from one lab: epothilone B and anesthesia.',
    href: '/epothilone',
  },
  {
    title: 'Drug safety',
    text: 'Independent experiments on the benefits and risks of the peptide BPC-157.',
    href: '/bpc157',
  },
  {
    title: 'Consciousness and AI sentience',
    text: 'Experiments and theory on how consciousness arises, including whether an AI could be conscious.',
    href: '/consciousness',
  },
];

export const WAYS_TO_GIVE = [
  {
    title: 'Card or Apple Pay',
    text: 'Fund any open proposal or request for proposals (RFP) from its page.',
  },
  {
    title: 'Donor-advised fund',
    text: 'Any US DAF, including Fidelity Charitable, Schwab, Vanguard and National Philanthropic Trust. Grants go to Endaoment (EIN 84-4661797), a 501(c)(3), for the ResearchHub Charitable Fund, so they are tax-deductible in the US.',
  },
  {
    title: 'ResearchCoin (RSC)',
    text: 'Give in RSC, or hold it on ResearchHub to earn Funding Credits that can only be spent on research proposals. Your principal stays yours.',
    href: '/endowment',
  },
  {
    title: 'Ask your own question',
    text: 'Describe what you want science to find out. ResearchHub drafts an RFP, scientists apply, and you fund the best plan.',
    href: '/',
  },
];

export const FAQ = [
  {
    question: 'Is ResearchHub an effective altruism organization?',
    answer:
      'No. ResearchHub is an independent open-science platform. It is built for the kind of giving effective altruists care about, though: you choose a specific study on a question you think is important and neglected, read its open peer review before you give, check how much it still needs, and follow its results afterward.',
  },
  {
    question: 'How does ResearchHub compare with GiveWell’s top charities?',
    answer:
      'They do different things. GiveWell recommends charities with measured cost per outcome, mostly in global health. ResearchHub funds research, whose value is harder to estimate in advance, and it has not been evaluated by charity evaluators such as GiveWell or Giving What We Can. It suits the part of your giving that goes to research bets, when you want to choose and follow the specific work.',
  },
  {
    question: 'How much of my gift reaches the research?',
    answer: `ResearchHub charges a platform fee of ${PLATFORM_FEE_PERCENTAGE_RSC}% on gifts in RSC and ${PLATFORM_FEE_PERCENTAGE_CARD}% on gifts by card or donor-advised fund, and card payments also pay processing. When a proposal goes through a university, indirect costs are 0–10%, against the much higher overhead rates common on government grants.`,
  },
  {
    question: 'Is my gift tax-deductible?',
    answer:
      'Gifts from a donor-advised fund go to Endaoment (EIN 84-4661797), a US 501(c)(3) public charity, for the ResearchHub Charitable Fund, so they are generally tax-deductible in the US. When a researcher attaches a nonprofit such as their university, funding is delivered to it in USD, which also makes gifts tax-deductible.',
  },
  {
    question: 'How do I know a proposal is any good?',
    answer:
      'Each proposal is preregistered: its methods and analysis are public before it is funded. Qualified reviewers critique it in the open, earning $150 in RSC for each approved review, and you can read their reviews before you give.',
  },
  {
    question: 'Can I fund a question nobody is working on yet?',
    answer:
      'Yes. Describe what you want science to find out, and ResearchHub drafts a request for proposals (RFP). Scientists apply with plans, the plans are reviewed in the open, and you fund the best one.',
  },
  {
    question: 'Can my AI agent find research to fund on ResearchHub?',
    answer:
      'Yes. ResearchHub runs an MCP server at https://mcp.researchhub.com/v1/mcp that lists open RFPs without an account. Setup for Claude, ChatGPT and other agents is at researchhub.com/agents.',
  },
];
