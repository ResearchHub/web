import { Metadata } from 'next';
import { buildOpenGraphMetadata, SITE_CONFIG } from '@/lib/metadata';
import { generateFAQStructuredData } from '@/lib/structured-data';
import { JsonLd } from '@/components/JsonLd';

const faqItems = [
  {
    question: 'What is ResearchHub?',
    answer:
      'ResearchHub is an open platform designed to accelerate the speed and transparency of science. It provides open-access publishing, paid peer review, and a funding marketplace — all in one place.',
  },
  {
    question: "What's wrong with traditional science publishing?",
    answer:
      'Peer reviewers work for free, publishing takes months or years, most research is locked behind paywalls, and grant review processes are slow with much of the funding going to indirect costs rather than experiments.',
  },
  {
    question: 'How does the ResearchHub Funding Marketplace work?',
    answer:
      'Researchers publicly preregister their study design, qualified reviewers critique proposals openly with paid turnaround in under 10 days, funders commit capital to approved proposals with low overhead (0–10%), and results are linked back to the original preregistration.',
  },
  {
    question: 'What is ResearchCoin (RSC)?',
    answer:
      'ResearchCoin (RSC) is an ERC20 token on Ethereum that rewards contributions that advance science — including funding research, peer review, replication, and discussion. RSC can be used for bounties, endowments, and self-funding proposals.',
  },
  {
    question: 'How can I fund research on ResearchHub?',
    answer:
      'Funders can contribute via RSC, credit card, Apple Pay, or a donor-advised fund (DAF) at any US provider, through our partner Endaoment (a 501(c)(3) nonprofit). Donations through Endaoment are tax-deductible.',
  },
  {
    question: 'Can I give from my Fidelity Charitable, Schwab, or Vanguard donor-advised fund?',
    answer:
      'Yes. ResearchHub accepts grants from any US donor-advised fund, including Fidelity Charitable, Schwab DAFgiving360, Vanguard Charitable, National Philanthropic Trust, and community foundations. Choose "Another donor-advised fund" when funding a proposal or RFP, then recommend a grant to Endaoment (EIN 84-4661797) for the ResearchHub Charitable Fund with the grant purpose shown. Donors with a DAF at Endaoment can give directly in checkout.',
  },
  {
    question: 'Is ResearchHub a good fit for effective altruists?',
    answer:
      'For the part of your giving that goes to research, often. You choose a specific, preregistered study on a question you think is important and neglected, read its open peer review before you give, see how much it still needs, and follow its results on the same page. ResearchHub has not been evaluated by charity evaluators such as GiveWell or Giving What We Can. More at researchhub.com/effective-altruism.',
  },
];

export const metadata: Metadata = {
  ...buildOpenGraphMetadata({
    title: 'About',
    description:
      'ResearchHub accelerates science with open-access publishing, paid peer review, and a transparent funding marketplace. Learn about our mission, features, and team.',
    url: '/about',
  }),
  title: {
    default: 'About',
    template: `%s | ${SITE_CONFIG.name}`,
  },
  keywords: [
    'ResearchHub',
    'open science',
    'open access',
    'peer review',
    'research funding',
    'ResearchCoin',
    'RSC',
    'science publishing',
    'preregistration',
    'reproducibility',
    'effective altruism',
  ],
};

export default function AboutLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="min-h-screen bg-white">
      {/* The Organization is already in the root layout. */}
      <JsonLd data={generateFAQStructuredData(faqItems)} />
      <main className="relative">{children}</main>
    </div>
  );
}
