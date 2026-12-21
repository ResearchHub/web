import { ArrowDown } from 'lucide-react';
import {
  HERO_BLOCK_BUTTON,
  HeroBlock,
  type HeroBlockFact,
  HeroBlockFacts,
  type HeroLink,
} from '@/components/Home/SplitHero';
import { type ArrowStep, StepArrows } from '@/components/Home/StepArrows';
import { EditorFaces } from '@/components/Journal/EditorFaces';

/** The bounties' section, which the block's button scrolls to. */
export const BOUNTIES_ID = 'open-bounties';

export const PEER_REVIEW_LINKS: readonly HeroLink[] = [
  {
    label: 'Peer review guidelines',
    href: 'https://docs.researchhub.com/researchhub-foundation/programs-and-initiatives/peer-review-program/peer-review-guidelines',
    external: true,
  },
];

/** From the docs' guidelines: no invite, the top 2 on each proposal are paid, ~10 days after acceptance. */
const FACTS: readonly HeroBlockFact[] = [
  { label: 'To start', value: 'No invite needed' },
  { label: 'Paid per proposal', value: 'Top 2 reviews' },
  { label: 'Payout', value: 'In about 10 days' },
  { label: 'Published', value: 'Under your name' },
];

/** Where peer review sits between a proposal and its funding. */
const STEPS: readonly ArrowStep[] = [
  {
    key: 'submitted',
    title: 'Submitted proposal',
    text: 'Researchers ask for funding',
    href: '/proposals',
  },
  { key: 'review', title: 'Peer review', text: 'Paid, public expert reviews' },
  { key: 'funded', title: 'Funded proposal', text: 'Reviews give funders context' },
];

export function PeerReviewSteps() {
  return <StepArrows label="Where peer review fits in funding" steps={STEPS} current="review" />;
}

/**
 * The program at a glance, in /fund's blue square beside the headline: the
 * reward, its terms beside the editors who decide, and a button down to the
 * open bounties.
 */
export function PeerReviewBlock() {
  return (
    <HeroBlock>
      <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <strong className="font-mono text-[48px] font-semibold leading-none tracking-[-0.05em] tablet:!text-[56px]">
          $150
        </strong>
        <span className="text-[16px] text-white/85 tablet:!text-[17px]">
          for each accepted review
        </span>
      </p>
      <div className="mt-5 grid gap-5 tablet:!grid-cols-2 tablet:!gap-8">
        <HeroBlockFacts facts={FACTS} />
        <EditorFaces />
      </div>
      <a href={`#${BOUNTIES_ID}`} className={HERO_BLOCK_BUTTON}>
        Find a proposal to review
        <ArrowDown className="h-4 w-4" aria-hidden />
      </a>
    </HeroBlock>
  );
}
