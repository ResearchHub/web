'use client';

import { type ReactNode, useCallback, useMemo, useEffect, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Work } from '@/types/work';
import { WorkMetadata } from '@/services/metadata.service';
import { Comment } from '@/types/comment';
import { CommentFeed } from '@/components/Comment/CommentFeed';
import { DocumentSections } from './DocumentSections';
import { ProposalActivityFeed } from './ProposalActivity/ProposalActivityFeed';
import { AuthorPosts } from '@/components/Comment/components/AuthorPosts';
import { PostVideoCallout } from './components/PostVideoCallout';
import { useStorageKey } from '@/utils/storageKeys';
import { useUser } from '@/contexts/UserContext';
import { useIsHydrated } from '@/hooks/useIsHydrated';
import { NewlyCreatedProposalModal } from '@/components/modals/NewlyCreatedProposalModal';
import { useShareModalContext } from '@/contexts/ShareContext';
import { buildPublicSharePath, isPubliclyShareable } from '@/utils/share';
import { useWorkTab } from './WorkHeader/WorkTabContext';
import { ProposalKeyInsights } from './KeyInsights/ProposalKeyInsights';
import { useNewKeyInsights } from '@/hooks/useNewKeyInsights';
import { AiPeerReviewSection } from './components/AiPeerReviewSection';
import { ProposalDiscussionTab } from './ProposalActivity/ProposalDiscussionTab';
import { ProposalReviewsTab } from './ProposalActivity/ProposalReviewsTab';

interface FundDocumentProps {
  work: Work;
  metadata: WorkMetadata;
  content?: string;
  authorPosts?: Comment[];
}

/** A heading that reads "Abstract", as the proposal editor writes it. */
const ABSTRACT_HEADING = /<h[23][^>]*>(?:\s|<[^>]+>)*(?:\d+[.)]\s*)?abstract\b/i;
/** A section title such as "Abstract" or "1. Abstract". */
const ABSTRACT_TITLE = /^(?:\d+[.)]\s*)?abstract\b/i;

export const FundDocument = ({ work, metadata, content, authorPosts = [] }: FundDocumentProps) => {
  const { activeTab } = useWorkTab();
  const storageKey = useStorageKey('rh-comments');
  const { user: reader } = useUser();
  const user = useIsHydrated() ? reader : null;
  const { showShareModal } = useShareModalContext();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isProposalVideoModalOpen, setIsProposalVideoModalOpen] = useState(false);
  const [videoModalInitialStep, setVideoModalInitialStep] = useState<1 | 2>(1);
  // Whether the author has dismissed the rich "Show funders who you are" CTA.
  // Hydrated from localStorage in the effect below; the brief flash on first
  // paint is acceptable for a one-line CTA shown only to the author.
  const [isVideoCtaDismissed, setIsVideoCtaDismissed] = useState(false);

  // Experimental "Author Posts" flag (presence-only — value is ignored). Controls:
  //   1. The PostVideoCallout / AuthorPosts surface on the paper tab.
  //   2. The `?new=true` post-creation modal: enabled => NewlyCreatedProposalModal
  //      (the video-prompting flow), disabled => the legacy ShareModal.
  const isAuthorPostsExpEnabled = searchParams.has('exp_posts');

  // Only the inline PostVideoCallout's "X" dismissal is persisted. The new-
  // proposal modal itself is gated purely by `?new=true` (consumed on first
  // mount), matching the old ShareModal behavior — no modal-seen flag.
  const videoCtaDismissKey = `proposal-video-cta-dismissed:${work.id}`;

  // Check if current user is an author of the work
  const isCurrentUserAuthor = useMemo(() => {
    if (!user?.id) return false;
    return work.authors.some(
      (authorship) => authorship.authorProfile.id === user?.authorProfile?.id
    );
  }, [user?.id, work.authors]);

  useEffect(() => {
    try {
      setIsVideoCtaDismissed(!!localStorage.getItem(videoCtaDismissKey));
    } catch {
      // localStorage unavailable (private mode, etc.) — non-fatal.
    }
  }, [videoCtaDismissKey]);

  useEffect(() => {
    const newParam = searchParams.get('new');
    if (newParam !== 'true') return;

    // Always consume the flag first so it doesn't re-fire on re-renders.
    const url = new URL(window.location.href);
    url.searchParams.delete('new');
    router.replace(url.pathname + url.search, { scroll: false });

    // Skip share/celebration modals for private proposals — the URL is not
    // publicly accessible so there is nothing meaningful to share.
    if (!isPubliclyShareable(work)) return;

    if (isAuthorPostsExpEnabled) {
      setVideoModalInitialStep(1);
      setIsProposalVideoModalOpen(true);
    } else {
      showShareModal({
        action: 'USER_OPENED_PROPOSAL',
        docTitle: work.title,
        url: `${window.location.origin}${buildPublicSharePath(work)}`,
        shouldShowConfetti: true,
      });
    }
  }, [searchParams, router, work, showShareModal, isAuthorPostsExpEnabled]);

  const persistVideoCtaDismissal = () => {
    try {
      localStorage.setItem(videoCtaDismissKey, `dismissed:${new Date().toISOString()}`);
    } catch {
      // localStorage unavailable (private mode, etc.) — non-fatal.
    }
    setIsVideoCtaDismissed(true);
  };

  const handleCloseProposalVideoModal = () => {
    setIsProposalVideoModalOpen(false);
  };

  const handleShowVideoGuide = () => {
    setVideoModalInitialStep(2);
    setIsProposalVideoModalOpen(true);
  };

  const showNewKeyInsights = useNewKeyInsights(work.aiPeerReview);

  // With the new key insights, the abstract shows open on the tab's first screen. The first section opens when no section is called "Abstract".
  const body = work.previewContent || content || '';
  const hasAbstractSection = useMemo(() => ABSTRACT_HEADING.test(body), [body]);
  const openAbstract = useCallback(
    (title: string, index: number) =>
      hasAbstractSection ? ABSTRACT_TITLE.test(title.trim()) : index === 0,
    [hasAbstractSection]
  );

  // The tabs sit above this in the layout; this is the open tab's content.
  const renderTabContent = useMemo(() => {
    const contentFor = (tab: typeof activeTab): ReactNode => {
      switch (tab) {
        case 'paper':
          return (
            <div>
              {/*
              Render the rich callout *or* the AuthorPosts section, never both.
              The callout is the empty-state surface for authors who haven't
              posted yet and haven't dismissed the prompt; once they post or
              dismiss, the AuthorPosts section takes over with the same
              "+ New post" affordance in its header.
              Gated behind `?exp_posts` while the surface is being validated.
            */}
              {isAuthorPostsExpEnabled &&
                (isCurrentUserAuthor && !isVideoCtaDismissed && authorPosts.length === 0 ? (
                  <PostVideoCallout
                    proposalTitle={work.title}
                    onShowGuide={handleShowVideoGuide}
                    onDismiss={persistVideoCtaDismissal}
                  />
                ) : (
                  <AuthorPosts
                    posts={authorPosts}
                    documentId={work.id}
                    contentType={work.contentType}
                    documentAuthors={work.authors}
                  />
                ))}
              <DocumentSections
                content={work.previewContent || content}
                emptyText="No content available"
                isOpenByDefault={showNewKeyInsights ? openAbstract : undefined}
                openOnDesktop
              />
            </div>
          );
        case 'activity':
          // Below lg only, where the tab shows; wider, the sidebar has the
          // activity and the tab is hidden, so the proposal shows instead.
          return (
            <>
              <div className="-mx-4 pt-4 tablet:!mx-0 lg:hidden" key="activity-tab">
                <ProposalActivityFeed work={work} metadata={metadata} />
              </div>
              <div className="hidden lg:block">{contentFor('paper')}</div>
            </>
          );
        case 'insights':
          if (showNewKeyInsights) {
            return (
              <ProposalKeyInsights
                work={work}
                bounties={metadata.bounties || []}
                place="tab"
                key="insights-tab"
              />
            );
          }
          return (
            <AiPeerReviewSection
              aiPeerReview={work.aiPeerReview}
              className="pt-6"
              key="insights-tab"
            />
          );
        case 'updates':
          return (
            <div className="space-y-6" key="updates-tab">
              <CommentFeed
                documentId={work.id}
                unifiedDocumentId={work.unifiedDocumentId || null}
                contentType={work.contentType}
                commentType="AUTHOR_UPDATE"
                key={`update-feed-${work.id}`}
                hideEditor={!isCurrentUserAuthor}
                workAuthors={work.authors}
                editorProps={{
                  placeholder: 'Write an update...',
                  commentType: 'AUTHOR_UPDATE',
                  storageKey: `${storageKey}-update-feed-${work.id}`,
                }}
                work={work}
              />
            </div>
          );
        case 'reviews':
          return <ProposalReviewsTab work={work} metadata={metadata} />;
        case 'conversation':
          return <ProposalDiscussionTab work={work} />;
        case 'bounties':
          return (
            <div className="space-y-6" key="bounties-tab">
              <CommentFeed
                unifiedDocumentId={work.unifiedDocumentId || null}
                documentId={work.id}
                contentType={work.contentType}
                commentType="BOUNTY"
                renderCommentActions={false}
                hideEditor={true}
                key={`bounty-feed-${work.id}`}
                workAuthors={work.authors}
                editorProps={{
                  storageKey: `${storageKey}-bounty-feed-${work.id}`,
                }}
                work={work}
              />
            </div>
          );
        default:
          return null;
      }
    };
    return contentFor(activeTab);
  }, [
    activeTab,
    work,
    metadata,
    content,
    storageKey,
    isCurrentUserAuthor,
    authorPosts,
    isVideoCtaDismissed,
    isAuthorPostsExpEnabled,
    openAbstract,
    showNewKeyInsights,
  ]);

  return (
    <div className="mt-5">
      {/* Outside the tab's content, so it stays put across tabs on a phone. */}
      {showNewKeyInsights && (
        <ProposalKeyInsights work={work} bounties={metadata.bounties || []} place="main" />
      )}
      {renderTabContent}
      <NewlyCreatedProposalModal
        isOpen={isProposalVideoModalOpen}
        onClose={handleCloseProposalVideoModal}
        initialStep={videoModalInitialStep}
        proposalTitle={work.title}
      />
    </div>
  );
};
