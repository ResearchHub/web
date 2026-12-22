'use client';

import { FC, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import type { ActivityCta, ActivityWork } from '../lib/activityWork.utils';

// The homepage's funding side panels, loaded on the first click rather than with the feed.
const ProposalContributePanel = dynamic(
  () =>
    import('@/components/Home/proposals/ProposalContributePanel').then(
      (m) => m.ProposalContributePanel
    ),
  { ssr: false }
);
const RfpPoolContributePanel = dynamic(
  () => import('@/components/Funding/RfpPoolContributePanel').then((m) => m.RfpPoolContributePanel),
  { ssr: false }
);

/**
 * Neutral on purpose: the card's one button never takes the primary colour. A touch
 * smaller on a phone, so the longest label still fits beside the share button in the
 * column next to the avatar, and the button doesn't tower over the icon there.
 */
const BUTTON_CLASS =
  'inline-flex h-9 flex-shrink-0 items-center justify-center whitespace-nowrap rounded-[10px] border border-gray-300 bg-white px-3 text-[13px] font-semibold text-gray-900 transition-colors hover:bg-gray-50 tablet:h-10 tablet:px-4 tablet:text-sm';

/** Borderless text with an arrow, the same for every action, money or not. */
const TEXT_CLASS =
  'group/cta inline-flex h-8 flex-shrink-0 items-center gap-1 whitespace-nowrap rounded-md px-1.5 text-[13px] font-semibold text-gray-700 transition-colors hover:text-gray-900';

interface ActivityCtaButtonProps {
  cta: ActivityCta;
  work: ActivityWork;
  /** Opens the card's side panel, for a "Read review" or "Read update" action. */
  onOpenComment?: () => void;
  /** `button` is the outlined button; `text` is a borderless link with an arrow. */
  appearance?: 'button' | 'text';
}

/**
 * The one thing a reader can do about an activity. Funding opens the side panel the
 * homepage's cards open; reading a review or update opens the side panel; everything else
 * is a link to where the activity happened.
 */
export const ActivityCtaButton: FC<ActivityCtaButtonProps> = ({
  cta,
  work,
  onOpenComment,
  appearance = 'button',
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const isText = appearance === 'text';
  const className = isText ? TEXT_CLASS : BUTTON_CLASS;

  const label =
    cta.kind === 'fund-proposal' ? (
      // The full label would squeeze the row on a phone.
      <>
        <span className="tablet:hidden">{cta.shortLabel}</span>
        <span className="hidden tablet:inline">{cta.label}</span>
      </>
    ) : (
      cta.label
    );
  const content = (
    <>
      {label}
      {isText && (
        <ArrowRight
          className="h-3.5 w-3.5 transition-transform group-hover/cta:translate-x-0.5"
          aria-hidden
        />
      )}
    </>
  );

  if (cta.kind === 'panel') {
    return (
      <button type="button" onClick={onOpenComment} className={className}>
        {content}
      </button>
    );
  }

  if (cta.kind === 'link') {
    return (
      <Link href={cta.href} className={className}>
        {content}
      </Link>
    );
  }

  const close = () => setIsModalOpen(false);

  // Funding panels mount only once opened: a feed holds many cards, and the modal
  // looks up the fundraise's nonprofit and wallet balances as soon as it renders.
  return (
    <>
      <button type="button" onClick={() => setIsModalOpen(true)} className={className}>
        {content}
      </button>
      {isModalOpen && cta.kind === 'fund-proposal' && (
        <ProposalContributePanel
          isOpen
          onClose={close}
          // The panel stays open on its thank-you screen, as on the homepage.
          onContributeSuccess={() => {}}
          fundraise={cta.fundraise}
          title={work.title}
          imageUrl={work.imageUrl}
          author={work.authors?.[0]?.fullName}
          returnPath={work.href}
        />
      )}
      {isModalOpen && cta.kind === 'fund-pool' && (
        <RfpPoolContributePanel
          isOpen
          onClose={close}
          fundingPool={cta.fundingPool}
          title={work.title}
          imageUrl={work.imageUrl}
          organization={cta.organization}
          isPrize={cta.isPrize}
          returnPath={work.href}
        />
      )}
    </>
  );
};
