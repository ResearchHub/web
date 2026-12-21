import { ArrowRight } from 'lucide-react';
import {
  HERO_BLOCK_BUTTON,
  HeroBlock,
  type HeroBlockFact,
  HeroBlockFacts,
  type HeroLink,
} from '@/components/Home/SplitHero';
import { type ArrowStep, StepArrows } from '@/components/Home/StepArrows';
import { Icon } from '@/components/ui/icons/Icon';
import { EditorFaces } from './EditorFaces';

const JOURNAL_DOCS_URL =
  'https://docs.researchhub.com/researchhub-foundation/programs-and-initiatives/researchhub-journal-rhj';

const AUTHOR_GUIDELINES_URL = `${JOURNAL_DOCS_URL}/author-guidelines`;

export const JOURNAL_ISSN = '3070-3395';

/** Every report in the journal is published under CC-BY 4.0. */
export const JOURNAL_LICENSE_URL = 'https://creativecommons.org/licenses/by/4.0/';

/** The journal's links, under the headline. */
export const JOURNAL_LINKS: readonly HeroLink[] = [
  {
    label: 'Get paid to peer review',
    href: '/peer-review',
  },
];

const JOURNAL_FACTS: readonly HeroBlockFact[] = [
  { label: 'Publishing fee', value: '$0' },
  { label: 'Peer review', value: 'Open and paid' },
  { label: 'License', value: 'CC-BY 4.0', href: JOURNAL_LICENSE_URL },
  { label: 'ISSN', value: JOURNAL_ISSN },
];

/** How a study gets into the journal, from its public docs; its reports are at Stage 1 today. */
const JOURNAL_STEPS: readonly ArrowStep[] = [
  { key: 'rfp', title: 'RFP', short: 'RFP', text: 'A funder asks a question.' },
  {
    key: 'proposal',
    title: 'Proposal',
    short: 'Proposal',
    text: 'Peer reviewed, then funded.',
  },
  {
    key: 'report',
    title: 'Stage 1 report',
    short: 'Stage 1',
    text: 'Methods fixed before any data.',
  },
  {
    key: 'results',
    title: 'Results',
    short: 'Results',
    text: 'Published when the study is done.',
  },
];

export function JournalSteps() {
  return <StepArrows label="How a study gets published" steps={JOURNAL_STEPS} current="report" />;
}

/**
 * The journal itself, in /fund's blue square beside the page's headline: its
 * mark, name and volume; its terms beside its editors; then its author
 * guidelines.
 */
export function JournalBlock() {
  return (
    <HeroBlock>
      <div className="flex items-center gap-4">
        <span className="flex h-14 w-14 shrink-0 items-center justify-center bg-white/10">
          <Icon name="rhJournal2" size={32} color="white" />
        </span>
        <div className="min-w-0">
          <p className="text-[24px] font-semibold leading-[1.1] tracking-[-0.035em] tablet:!text-[32px]">
            ResearchHub Journal
          </p>
          <p className="mt-1 text-[13px] text-white/80">Vol. 1 · 2026</p>
        </div>
      </div>
      <div className="mt-5 grid gap-5 tablet:!grid-cols-2 tablet:!gap-8">
        <HeroBlockFacts facts={JOURNAL_FACTS} />
        <EditorFaces />
      </div>
      <a
        href={AUTHOR_GUIDELINES_URL}
        target="_blank"
        rel="noopener noreferrer"
        className={HERO_BLOCK_BUTTON}
      >
        Read the author guidelines
        <ArrowRight className="h-4 w-4" aria-hidden />
      </a>
    </HeroBlock>
  );
}

/** Who publishes the journal, at the page's foot. */
export function JournalPublisher() {
  return (
    <p className="text-[13px] leading-relaxed text-navy/60">
      ResearchHub Journal is published by ResearchHub, 548 Market Street PMB 26680, San Francisco,
      CA 94104, USA.{' '}
      <a
        href={JOURNAL_DOCS_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="font-medium text-primary-600 hover:underline"
      >
        About the journal
      </a>
    </p>
  );
}
