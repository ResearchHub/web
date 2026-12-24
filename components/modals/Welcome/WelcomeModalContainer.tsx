'use client';

import { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { useSearchParams } from 'next/navigation';
import { useUser } from '@/contexts/UserContext';
import { UserService } from '@/services/user.service';
import { isFundReturn } from '@/components/Funding/fundPanelResume';
import { isWelcomeHeld, OPEN_WELCOME_EVENT } from './openWelcome';

// Loaded only when the card is about to show, so everyone else never downloads it.
const WelcomeModal = dynamic(() => import('./WelcomeModal').then((m) => m.WelcomeModal), {
  ssr: false,
});

/** Add `?onboarding` to any URL to open the welcome card, signed in or not. */
const PREVIEW_PARAM = 'onboarding';

/** Set in this browser once a user has seen the card, keyed by their id. */
const seenKey = (userId: number) => `rh:onboarding-seen:${userId}`;

function hasSeenHere(userId: number): boolean {
  try {
    return window.localStorage.getItem(seenKey(userId)) != null;
  } catch {
    return false;
  }
}

function markSeenHere(userId: number) {
  try {
    window.localStorage.setItem(seenKey(userId), new Date().toISOString());
  } catch {
    // Storage off (private mode): the server's record still stops it next time.
  }
}

/** Set in this tab, to the user's id, while the card they were shown is still open. */
const OPEN_KEY = 'rh:onboarding-open';

function wasLeftOpen(userId: number): boolean {
  try {
    return window.sessionStorage.getItem(OPEN_KEY) === String(userId);
  } catch {
    return false;
  }
}

function setLeftOpen(userId: number | null) {
  try {
    if (userId) window.sessionStorage.setItem(OPEN_KEY, String(userId));
    else window.sessionStorage.removeItem(OPEN_KEY);
  } catch {
    // Storage off (private mode): a page load closes the card for good.
  }
}

/**
 * Shows the welcome card to a signed-in user who has not been through onboarding yet
 * (`hasCompletedOnboarding` is false), and records that the moment the card shows, not
 * when it is closed, so it never shows twice. It is recorded twice over: on the server,
 * and in this browser, so a failed save never brings it back on the next visit. A sign-up
 * made in order to pay gets it on the next visit instead (`holdWelcome`).
 * Signing in can load the page again just after the card opens (`/` is a different page for
 * members), so until it is closed, a page load in the same tab brings it back.
 * `?onboarding`, or anything that calls `openWelcome()` (the homepage's Learn more),
 * opens it for anyone, whatever they have seen.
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
    const leftOpen = !!userId && wasLeftOpen(userId);
    if ((isNewUser || leftOpen) && userId && shownToUserId.current !== userId) {
      // Someone who signed up to pay finishes that first.
      if (isWelcomeHeld() || isFundReturn(window.location.href)) return;
      shownToUserId.current = userId;
      if (leftOpen) {
        setIsOpen(true);
        return;
      }
      if (!hasSeenHere(userId)) {
        markSeenHere(userId);
        setLeftOpen(userId);
        setIsOpen(true);
        UserService.completeOnboarding().catch((error) => {
          console.error('Could not record that onboarding was shown:', error);
        });
        return;
      }
    }
    if (isPreview && !previewShown.current) {
      previewShown.current = true;
      setIsOpen(true);
    }
  }, [isLoading, isNewUser, isPreview, userId]);

  useEffect(() => {
    const open = () => setIsOpen(true);
    window.addEventListener(OPEN_WELCOME_EVENT, open);
    return () => window.removeEventListener(OPEN_WELCOME_EVENT, open);
  }, []);

  const close = () => {
    setLeftOpen(null);
    setIsOpen(false);
  };

  if (!isOpen) return null;
  return <WelcomeModal isOpen={isOpen} onClose={close} />;
}
