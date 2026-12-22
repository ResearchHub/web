'use client';

import { useRef, useState } from 'react';
import { Globe2, Link2 } from 'lucide-react';
import { Work } from '@/types/work';
import { WorkMetadata } from '@/services/metadata.service';
import { BaseMenuItem } from '@/components/ui/form/BaseMenu';
import { ConfirmationModal } from '@/components/ui/form/ConfirmationModal';
import { ContributeToFundraiseModal } from '@/components/modals/ContributeToFundraiseModal';
import { useFundPanel } from '@/components/Funding/FundPanelContext';
import { isAwardMechanism } from '@/components/Funding/lib/fundingMechanism';
import { getLinkedGrantLink } from '@/components/work/lib/linkedGrant';
import { WorkCoverCard } from '@/components/work/WorkCoverCard';
import { ShareLinkModal } from '@/components/modals/ShareLinkModal';
import { useShareModalContext } from '@/contexts/ShareContext';
import { useUser } from '@/contexts/UserContext';
import { useRouter } from 'next/navigation';
import { isFundraiseActive, getEffectiveStatus } from '@/components/Fund/lib/fundraiseUtils';
import { PostService } from '@/services/post.service';
import { extractApiErrorMessage } from '@/services/lib/serviceUtils';
import { buildWorkUrl } from '@/utils/url';
import { aiShareModalParams, buildPublicSharePath, isPubliclyShareable } from '@/utils/share';
import toast from 'react-hot-toast';
import { OtherProposals } from './OtherProposals';
import { RfpHoverCard } from './RfpHoverCard';
import { WorkHeader } from './WorkHeader';
import { ProposalHero } from '@/components/work/ProposalHero/ProposalHero';

interface WorkHeaderProposalProps {
  work: Work;
  metadata: WorkMetadata;
  /**
   * `column`, the default: the phone cover at the top of the reading column,
   * with the Fund panel. `banner`: from tablet up, the hero across the page
   * over the column and the funding card (ProposalHero).
   */
  placement?: 'column' | 'banner';
}

/** Who proposes it, for the phone cover's and the Fund panel's top line: the lead author, and how many more. */
function proposerLabel(work: Work): string | undefined {
  const [lead, ...others] = work.authors;
  if (!lead) return undefined;
  const name = lead.authorProfile.fullName;
  return others.length > 0 ? `${name} and ${others.length} more` : name;
}

/** The RFP a proposal answers, as the line over its title. */
function InResponseTo({ work }: { work: Work }) {
  const { title, href } = getLinkedGrantLink(work);
  if (!title) return null;
  const name =
    href && work.linkedGrant ? (
      <RfpHoverCard grant={work.linkedGrant} title={title} href={href} />
    ) : (
      <span className="font-medium text-gray-900">{title}</span>
    );
  return (
    <p className="min-w-0 text-[13.5px] leading-5 text-gray-500">
      In response to {name}
      <OtherProposals work={work} />
    </p>
  );
}

/**
 * The proposal's title at the top of the page's reading column, with the RFP
 * it answers over it. The byline, tabs and funding card live in the page
 * beneath it; this keeps the Fund panel they open, and the proposal's own
 * menu actions (share link, make public).
 */
export function WorkHeaderProposal({
  work,
  metadata,
  placement = 'column',
}: WorkHeaderProposalProps) {
  const { isFundPanelOpen, resume, closeFundPanel } = useFundPanel();
  // Funding ends on the panel's thank-you screen; the share prompt waits for it to close.
  const hasJustFundedRef = useRef(false);
  const [isMakePublicModalOpen, setIsMakePublicModalOpen] = useState(false);
  const [isMakingPublic, setIsMakingPublic] = useState(false);
  const [isShareLinkModalOpen, setIsShareLinkModalOpen] = useState(false);
  const [updatedWork, setUpdatedWork] = useState<Work | null>(null);
  const { showShareModal } = useShareModalContext();
  const { user } = useUser();
  const router = useRouter();

  const displayedWork = updatedWork ?? work;
  const isAward = isAwardMechanism(displayedWork.linkedGrant?.fundingMechanism);
  const fundraise = metadata.fundraising ?? null;

  const isActive = fundraise ? isFundraiseActive(fundraise) : false;
  const isOwner = user?.id != null && displayedWork.createdByUserId === user.id;
  const canMakePublic =
    displayedWork.contentType === 'preregistration' &&
    displayedWork.isPublic === false &&
    displayedWork.linkedGrant?.applicationVisibility !== 'PRIVATE' &&
    (isOwner || !!user?.isModerator || !!user?.authorProfile?.isHubEditor);

  // Superset of the backend's rule, which is authoritative and also allows grant
  // creators — they aren't identifiable from `work`, so they don't see the option.
  const hasClearedModeration =
    displayedWork.moderationStatus !== 'PENDING' && displayedWork.moderationStatus !== 'DECLINED';
  const canShareLink =
    displayedWork.contentType === 'preregistration' &&
    displayedWork.isPublic === false &&
    displayedWork.unifiedDocumentId != null &&
    hasClearedModeration &&
    (isOwner || !!user?.isModerator || !!user?.authorProfile?.isHubEditor);

  const handleContributeSuccess = () => {
    hasJustFundedRef.current = true;
    router.refresh();
  };

  const handleFundPanelClose = () => {
    closeFundPanel();
    if (!hasJustFundedRef.current) return;
    hasJustFundedRef.current = false;
    if (!isPubliclyShareable(displayedWork)) return;

    showShareModal({
      url: `${globalThis.location.origin}${buildPublicSharePath(displayedWork)}`,
      docTitle: displayedWork.title,
      action: 'USER_FUNDED_PROPOSAL',
      ...aiShareModalParams(displayedWork),
    });
  };

  const proposer = proposerLabel(displayedWork);

  const handleMakePublic = async () => {
    setIsMakingPublic(true);

    try {
      const publicProposal = await PostService.makePublic(displayedWork.id);
      setUpdatedWork(publicProposal);
      setIsMakePublicModalOpen(false);
      toast.success('Proposal is now public');
      router.refresh();
    } catch (error) {
      toast.error(extractApiErrorMessage(error, 'Failed to make proposal public'));
    } finally {
      setIsMakingPublic(false);
    }
  };

  const additionalMenuItems =
    canMakePublic || canShareLink ? (
      <>
        {canShareLink && (
          <BaseMenuItem onSelect={() => setIsShareLinkModalOpen(true)}>
            <Link2 className="h-4 w-4 mr-2" />
            Share link
          </BaseMenuItem>
        )}
        {canMakePublic && (
          <BaseMenuItem onSelect={() => setIsMakePublicModalOpen(true)}>
            <Globe2 className="h-4 w-4 mr-2" />
            Make public
          </BaseMenuItem>
        )}
      </>
    ) : undefined;

  const isClosed = fundraise ? getEffectiveStatus(fundraise) === 'CLOSED' : false;

  // Null, not undefined, when open: no "Peer review for $150" eyebrow either.
  // The funding card's Review button already offers the bounty.
  const closedBadge = isClosed ? (
    <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-600">
      Fundraise closed
    </span>
  ) : null;

  const shareLinkModals = (
    <>
      {canShareLink && displayedWork.unifiedDocumentId != null && (
        <ShareLinkModal
          isOpen={isShareLinkModalOpen}
          onClose={() => setIsShareLinkModalOpen(false)}
          unifiedDocumentId={displayedWork.unifiedDocumentId}
          proposalPath={buildWorkUrl({
            id: displayedWork.id,
            contentType: displayedWork.contentType,
            slug: displayedWork.slug,
          })}
        />
      )}

      <ConfirmationModal
        isOpen={isMakePublicModalOpen}
        onClose={() => setIsMakePublicModalOpen(false)}
        onConfirm={handleMakePublic}
        title="Make this proposal public?"
        description="Anyone will be able to view it. This cannot be undone."
        confirmLabel={isMakingPublic ? 'Making public...' : 'Make public'}
        isConfirming={isMakingPublic}
      />
    </>
  );

  // Over the page, from tablet up: the hero. Its menu keeps its own
  // share-link and make-public dialogs; the Fund panel stays with the column.
  if (placement === 'banner') {
    return (
      <>
        <ProposalHero
          work={displayedWork}
          metadata={metadata}
          additionalMenuItems={additionalMenuItems}
          badges={closedBadge}
          lead={<InResponseTo work={displayedWork} />}
        />
        {shareLinkModals}
      </>
    );
  }

  return (
    <>
      {/* Phones: production's cover, the image edge to edge at the top with the
            way back on it and the title on a navy band, then the RFP it answers.
            No author eyebrow: the byline right below names them. */}
      <div className="-mx-4 -mt-4 tablet:hidden">
        <WorkHeader
          work={displayedWork}
          metadata={metadata}
          additionalMenuItems={additionalMenuItems}
          cover={{
            imageUrl: displayedWork.image,
            badges: closedBadge,
            zoomable: true,
          }}
          hideInsightsButton
        />
        <div className="px-4 pt-3 empty:hidden">
          <InResponseTo work={displayedWork} />
        </div>
      </div>

      {fundraise && isActive && (
        <ContributeToFundraiseModal
          isOpen={isFundPanelOpen}
          resume={resume}
          onClose={handleFundPanelClose}
          onContributeSuccess={handleContributeSuccess}
          fundraise={fundraise}
          proposalTitle={displayedWork.title}
          work={displayedWork}
          isAward={isAward}
          variant="panel"
          topContent={
            <WorkCoverCard
              title={displayedWork.title}
              eyebrow={proposer ? `Proposal · ${proposer}` : 'Proposal'}
              imageUrl={displayedWork.image}
            />
          }
          successText={
            isAward
              ? 'The prize has been awarded to this proposal.'
              : "Your name now shows with this proposal's funders."
          }
        />
      )}

      {shareLinkModals}
    </>
  );
}
