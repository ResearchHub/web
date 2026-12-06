'use client';

import { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { useSearchParams } from 'next/navigation';
import { useUser } from '@/contexts/UserContext';
import { UserService } from '@/services/user.service';

// Loaded only when the card is about to show, so everyone else never downloads it.
const WelcomeModal = dynamic(() => import('./WelcomeModal').then((m) => m.WelcomeModal), {
  ssr: false,
});

/** Add `?onboarding` to any URL to open the welcome card, signed in or not. */
const PREVIEW_PARAM = 'onboarding';

/**
 * Shows the welcome card to a signed-in user who has not been through onboarding yet
 * (`hasCompletedOnboarding` is false), and records that the moment the card shows, not
 * when it is closed, so it never shows twice. `?onboarding` opens it for anyone, for
 * review and testing.
 */
export function WelcomeModalContainer() {
  const { user, isLoading } = useUser();
  const isPreview = useSearchParams().has(PREVIEW_PARAM);
  const [isOpen, setIsOpen] = useState(false);
  /** The user this card was already shown to, so a refreshed user object cannot reopen it. */
  const shownToUserId = useRef<number | null>(null);
  const previewShown = useRef(false);

  const userId = user?.id || null;
  const isNewUser = !!userId && user?.hasCompletedOnboarding === false;

  useEffect(() => {
    if (isLoading) return;
    if (isNewUser && shownToUserId.current !== userId) {
      shownToUserId.current = userId;
      setIsOpen(true);
      UserService.completeOnboarding().catch((error) => {
        console.error('Could not record that onboarding was shown:', error);
      });
      return;
    }
    if (isPreview && !previewShown.current) {
      previewShown.current = true;
      setIsOpen(true);
    }
  }, [isLoading, isNewUser, isPreview, userId]);

  if (!isOpen) return null;
  return <WelcomeModal isOpen={isOpen} onClose={() => setIsOpen(false)} />;
}
