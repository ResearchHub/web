'use client';

import { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import ShareModal, { ShareAction } from '@/components/modals/ShareModal';

interface ShareModalContextType {
  showShareModal: (params: {
    url: string;
    docTitle: string;
    action: ShareAction;
    shouldShowConfetti?: boolean;
    aiPostId?: number;
    /** A post already written for this page; no draft is asked for. */
    postText?: string;
    previewImageUrl?: string;
  }) => void;
  hideShareModal: () => void;
}

const ShareModalContext = createContext<ShareModalContextType | undefined>(undefined);

export function useShareModalContext() {
  const context = useContext(ShareModalContext);
  if (!context) {
    throw new Error('useShareModalContext must be used within ShareModalProvider');
  }
  return context;
}

export function ShareModalProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [shareUrl, setShareUrl] = useState<string>('');
  const [docTitle, setDocTitle] = useState('');
  const [action, setAction] = useState<ShareAction>('USER_FUNDED_PROPOSAL');
  const [shouldShowConfetti, setShouldShowConfetti] = useState(true);
  const [aiPostId, setAiPostId] = useState<number>();
  const [postText, setPostText] = useState<string>();
  const [previewImageUrl, setPreviewImageUrl] = useState<string>();

  const showShareModal = useCallback(
    ({
      url,
      docTitle,
      action,
      shouldShowConfetti,
      aiPostId,
      postText,
      previewImageUrl,
    }: {
      url: string;
      docTitle: string;
      action: ShareAction;
      shouldShowConfetti?: boolean;
      aiPostId?: number;
      postText?: string;
      previewImageUrl?: string;
    }) => {
      setShareUrl(url);
      setDocTitle(docTitle);
      setAction(action);
      setIsOpen(true);
      setShouldShowConfetti(shouldShowConfetti ?? true);
      setAiPostId(aiPostId);
      setPostText(postText);
      setPreviewImageUrl(previewImageUrl);
    },
    []
  );

  const hideShareModal = useCallback(() => {
    setIsOpen(false);
    setShareUrl('');
  }, []);

  return (
    <ShareModalContext.Provider value={{ showShareModal, hideShareModal }}>
      {children}
      <ShareModal
        isOpen={isOpen}
        onClose={hideShareModal}
        url={shareUrl}
        docTitle={docTitle}
        action={action}
        shouldShowConfetti={shouldShowConfetti}
        aiPostId={aiPostId}
        postText={postText}
        previewImageUrl={previewImageUrl}
      />
    </ShareModalContext.Provider>
  );
}
