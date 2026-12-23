'use client';

import { Fragment, useRef, useEffect, useState } from 'react';
import { Dialog, Transition } from '@headlessui/react';
import Confetti from 'react-confetti';
import { PartyPopper, Copy, Share, Check, Link2, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import SocialShareButtons from '@/components/SocialShareButtons';
import SharePostPreview from '@/components/SharePostPreview';
import { FULL_DRAWER_HEIGHT, SwipeableDrawer } from '@/components/ui/SwipeableDrawer';
import { useIsMobile } from '@/hooks/useIsMobile';
import { useGeneratedSharePost } from '@/hooks/useGeneratedSharePost';
import AnalyticsService, { LogEvent } from '@/services/analytics.service';

export type ShareAction =
  | 'USER_OPENED_PROPOSAL'
  | 'USER_PEER_REVIEWED'
  | 'USER_FUNDED_PROPOSAL'
  | 'USER_ASKED_QUESTION'
  | 'USER_PLEDGED_QUESTION'
  | 'USER_SHARED_DOCUMENT';

interface ShareConfig {
  title: (docTitle: string, url: string) => React.ReactNode;
  description: (docTitle: string) => React.ReactNode;
  socialText: (docTitle: string) => string;
  IconComponent: React.ElementType;
}

export const SHARE_CONFIGS: Record<ShareAction, ShareConfig> = {
  USER_OPENED_PROPOSAL: {
    IconComponent: PartyPopper,
    title: (docTitle, url) => <>Congratulations on opening a proposal</>,
    description: (docTitle) => (
      <>
        Share a link to your proposal on social media to get more eyes on your work, including
        potential funders.
      </>
    ),
    socialText: (docTitle) => `New experiment proposal: ${docTitle}\n\n`,
  },
  USER_PEER_REVIEWED: {
    IconComponent: PartyPopper,
    title: (docTitle, url) => <>Thank you for your review</>,
    description: (docTitle) => (
      <>
        Thank you for reviewing{' '}
        <span className="font-semibold text-blue-600" title={docTitle}>
          {docTitle}
        </span>
        .{` `}Share your review with others.
      </>
    ),
    socialText: (docTitle) => `I just peer reviewed: ${docTitle} on ResearchHub!`,
  },
  USER_FUNDED_PROPOSAL: {
    IconComponent: PartyPopper,
    title: (docTitle, url) => <>You're a Research Champion!</>,
    description: (docTitle) => (
      <>
        Thank you for funding{' '}
        <span className="font-semibold text-blue-600" title={docTitle}>
          {docTitle}
        </span>
        .{` `}Your support is vital. Help us spread the word.
      </>
    ),
    socialText: (docTitle) => `I just funded: ${docTitle} on ResearchHub!`,
  },
  USER_ASKED_QUESTION: {
    IconComponent: PartyPopper,
    title: () => <>Your question is open. Share it</>,
    description: () => <>At 10 backers, a reviewer checks it.</>,
    socialText: (docTitle) => docTitle,
  },
  USER_PLEDGED_QUESTION: {
    IconComponent: PartyPopper,
    title: () => <>You’re in. Bring one more?</>,
    description: () => <>More backers means more money for the study.</>,
    socialText: (docTitle) => docTitle,
  },
  USER_SHARED_DOCUMENT: {
    IconComponent: Share,
    title: (docTitle, url) => {
      const getShareType = (url: string): string => {
        if (url.includes('/question/') || url.includes('/pools/questions/')) return 'Question';
        if (url.includes('/report/')) return 'Registered Report';
        if (url.includes('/post/')) return 'Preprint';
        if (url.includes('/paper/')) return 'Paper';
        if (url.includes('/proposal/')) return 'Proposal';
        if (url.includes('/rfp/')) return 'Request for Proposal';
        return '';
      };
      const type = getShareType(url);
      return <>Share {type}</>;
    },
    description: (docTitle: string) => (
      <>
        Help others discover{' '}
        <span className="font-semibold text-primary-600" title={docTitle}>
          {docTitle}
        </span>{' '}
        by sharing it on social media.
      </>
    ),
    socialText: (docTitle: string) => `${docTitle}`,
  },
};

interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  docTitle: string;
  url: string;
  action: ShareAction;
  shouldShowConfetti?: boolean;
  /** Post id of a proposal or RFP; swaps the description for an AI-written post preview. */
  aiPostId?: number;
  /** A post that came with the page, shown in the same preview with nothing to wait for. */
  postText?: string;
  /** The image the shared link's card shows on social sites. */
  previewImageUrl?: string;
}

export default function ShareModal({
  isOpen,
  onClose,
  docTitle,
  url,
  action,
  shouldShowConfetti = true,
  aiPostId,
  postText,
  previewImageUrl,
}: ShareModalProps) {
  const config = SHARE_CONFIGS[action];
  const hasAiPost = aiPostId != null || postText != null;
  const fallbackText = config.socialText(docTitle).trim();
  const generated = useGeneratedSharePost(isOpen ? aiPostId : null);
  const [draft, setDraft] = useState<string | null>(null);
  // While the draft is being written the preview shows a placeholder, but the
  // buttons still share the title so a quick click is never a dead end.
  const previewText =
    draft ?? postText ?? generated.text ?? (generated.failed ? fallbackText : null);
  const [displayData, setDisplayData] = useState<{
    title: React.ReactNode;
    description: React.ReactNode;
  } | null>(null);

  const [copied, setCopied] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);
  const [modalDimensions, setModalDimensions] = useState({ width: 0, height: 0 });
  const modalRef = useRef<HTMLDivElement>(null);
  const isMobile = useIsMobile();
  const [hasOpened, setHasOpened] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setHasOpened(true);
      setDraft(null);
      setDisplayData({
        title: config.title(docTitle, url),
        description: config.description(docTitle),
      });

      AnalyticsService.logEvent(LogEvent.SHARE_MODAL_OPENED, {
        action,
        docTitle,
        url,
      });
      setShowConfetti(shouldShowConfetti);
      const timeout = setTimeout(() => {
        if (modalRef.current) {
          const width = modalRef.current.offsetWidth;
          const height = modalRef.current.offsetHeight;
          setModalDimensions({ width, height });
        }
      }, 100);
      return () => clearTimeout(timeout);
    } else {
      setShowConfetti(false);
    }
  }, [isOpen, action, docTitle, url, shouldShowConfetti, config]);

  const handleCopy = () => {
    const urlWithUtm = new URL(url, window.location.origin);
    urlWithUtm.searchParams.set('utm_source', 'copy_url');
    urlWithUtm.searchParams.set('utm_medium', 'social_share');
    // AI share posts keep the URL.
    const finalUrl = hasAiPost ? url : urlWithUtm.toString();

    navigator.clipboard.writeText(finalUrl);
    setCopied(true);
    AnalyticsService.logEvent(LogEvent.CLICKED_SHARE_VIA_URL, {
      action,
      docTitle,
      url: finalUrl,
    });
    setTimeout(() => setCopied(false), 2000);
  };

  const handleClose = () => {
    AnalyticsService.logEvent(LogEvent.SHARE_MODAL_CLOSED, {
      action,
      docTitle,
      url,
    });
    onClose();
  };

  // The link in a quiet field, with the copy button at its end.
  const copyLinkRow = (
    <div className="flex items-center gap-2 rounded-xl border border-gray-200 bg-gray-50 py-1.5 pl-3 pr-1.5">
      <Link2 className="h-4 w-4 shrink-0 text-gray-400" aria-hidden="true" />
      <input
        type="text"
        name="share-url"
        id="share-url"
        aria-label="Link"
        className="min-w-0 flex-1 border-0 bg-transparent p-0 text-sm text-gray-700 focus:outline-none focus:ring-0"
        value={url}
        onFocus={(event) => event.target.select()}
        readOnly
      />
      <Button size="md" onClick={handleCopy} className="shrink-0 gap-1.5">
        {copied ? (
          <Check className="h-4 w-4" aria-hidden="true" />
        ) : (
          <Copy className="h-4 w-4" aria-hidden="true" />
        )}
        {copied ? 'Copied' : 'Copy link'}
      </Button>
    </div>
  );

  const confetti = showConfetti && modalDimensions.width > 0 && (
    <Confetti
      width={modalDimensions.width}
      height={modalDimensions.height}
      gravity={0.2}
      recycle={false}
      numberOfPieces={100}
      colors={['#f97316', '#3971ff']}
    />
  );

  // The same body in the phone's drawer and the desktop's dialog: the post
  // to share (an AI draft for proposals and RFPs), where to share it, and
  // the link. The drawer's header carries the title; the dialog's own header
  // also carries the description.
  const shareContent = (
    <div className="space-y-6">
      {isMobile && displayData && !hasAiPost && (
        <p className="text-sm text-gray-600">{displayData.description}</p>
      )}

      {hasAiPost && (
        <SharePostPreview
          text={previewText}
          isGenerated={generated.text !== null}
          docTitle={docTitle}
          url={url}
          imageUrl={previewImageUrl}
          onChange={setDraft}
        />
      )}

      <section>
        <h3 className="mb-2 text-sm font-medium text-gray-900">Share to</h3>
        <SocialShareButtons
          action={action}
          docTitle={docTitle}
          url={url}
          {...(hasAiPost ? { text: previewText ?? fallbackText, addUtm: false } : {})}
        />
      </section>

      <section>
        <h3 className="mb-2 text-sm font-medium text-gray-900">Or copy the link</h3>
        {copyLinkRow}
      </section>
    </div>
  );

  // Phones get the whole screen, as a sheet that swipes down to close. Every
  // page carries this modal, so the drawer mounts on the first share only.
  if (isMobile) {
    if (!hasOpened) return null;
    return (
      <SwipeableDrawer
        isOpen={isOpen}
        onClose={handleClose}
        height={FULL_DRAWER_HEIGHT}
        header={
          <div className="border-b border-gray-200 pb-3 pr-10">
            <span className="text-lg font-semibold text-gray-900">
              {displayData?.title ?? 'Share'}
            </span>
          </div>
        }
      >
        <div ref={modalRef} className="relative pb-4">
          {confetti}
          {shareContent}
        </div>
      </SwipeableDrawer>
    );
  }

  return (
    <Transition appear show={isOpen} as={Fragment}>
      <Dialog as="div" className="relative z-50" onClose={handleClose}>
        <Transition.Child
          as={Fragment}
          enter="ease-out duration-300"
          enterFrom="opacity-0"
          enterTo="opacity-100"
          leave="ease-in duration-200"
          leaveFrom="opacity-100"
          leaveTo="opacity-0"
        >
          <div className="fixed inset-0 bg-black !bg-opacity-50" />
        </Transition.Child>

        <div className="fixed inset-0 overflow-y-auto">
          <div className="flex min-h-full items-center justify-center p-4">
            <Transition.Child
              as={Fragment}
              enter="ease-out duration-300"
              enterFrom="opacity-0 scale-95"
              enterTo="opacity-100 scale-100"
              leave="ease-in duration-200"
              leaveFrom="opacity-100 scale-100"
              leaveTo="opacity-0 scale-95"
            >
              <Dialog.Panel
                ref={modalRef}
                className="relative w-full max-w-[560px] overflow-hidden rounded-2xl bg-white text-left shadow-xl"
              >
                {confetti}
                <div className="flex items-start gap-3 border-b border-gray-100 px-6 pb-4 pt-5">
                  {/* A celebration gets its icon; a plain share needs none. */}
                  {action !== 'USER_SHARED_DOCUMENT' && (
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-50 text-primary-600">
                      <config.IconComponent className="h-5 w-5" aria-hidden="true" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1 pt-0.5">
                    <Dialog.Title className="text-lg font-semibold text-gray-900">
                      {displayData?.title}
                    </Dialog.Title>
                    {displayData && !hasAiPost && (
                      <p className="mt-1 text-sm text-gray-600">{displayData.description}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={handleClose}
                    aria-label="Close"
                    className="-mr-2 -mt-1 shrink-0 rounded-full p-2 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600 focus:outline-none"
                  >
                    <X className="h-5 w-5" aria-hidden="true" />
                  </button>
                </div>

                <div className="px-6 pb-6 pt-5">{shareContent}</div>
              </Dialog.Panel>
            </Transition.Child>
          </div>
        </div>
      </Dialog>
    </Transition>
  );
}
