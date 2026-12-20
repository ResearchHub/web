'use client';

import { createContext, useContext, useState, useCallback } from 'react';
import AuthModal from '@/components/modals/Auth/AuthModal';
import { useSession } from 'next-auth/react';
import AnalyticsService, { LogEvent } from '@/services/analytics.service';

interface AuthModalContextType {
  /** `reason` takes the place of the form's usual line under its heading: why to sign in now. */
  showAuthModal: (onSuccess?: () => void, reason?: string) => void;
  hideAuthModal: () => void;
}

const AuthModalContext = createContext<AuthModalContextType | undefined>(undefined);

export function useAuthModalContext() {
  const context = useContext(AuthModalContext);
  if (!context) {
    throw new Error('useAuthModalContext must be used within AuthModalProvider');
  }
  return context;
}

export function AuthModalProvider({ children }: { children: React.ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<(() => void) | undefined>();
  const [reason, setReason] = useState<string | undefined>();

  const showAuthModal = useCallback((onSuccess?: () => void, why?: string) => {
    setIsOpen(true);
    setReason(why);
    AnalyticsService.logEvent(LogEvent.AUTH_MODAL_OPENED);
    setPendingAction(() => onSuccess);
  }, []);

  const hideAuthModal = useCallback(() => {
    setIsOpen(false);
    setPendingAction(undefined);
    AnalyticsService.logEvent(LogEvent.AUTH_MODAL_CLOSED);
  }, []);

  const handleSuccess = useCallback(() => {
    if (typeof pendingAction === 'function') {
      pendingAction();
    }
    hideAuthModal();
  }, [pendingAction, hideAuthModal]);

  return (
    <AuthModalContext.Provider value={{ showAuthModal, hideAuthModal }}>
      {children}
      <AuthModal
        isOpen={isOpen}
        onClose={hideAuthModal}
        onSuccess={handleSuccess}
        reason={reason}
      />
    </AuthModalContext.Provider>
  );
}

export function useAuthenticatedAction() {
  const { data: session } = useSession();
  const authModal = useContext(AuthModalContext);

  if (!authModal) {
    throw new Error('useAuthenticatedAction must be used within AuthModalProvider');
  }

  const executeAuthenticatedAction = useCallback(
    (action: () => void) => {
      if (session) {
        action();
      } else {
        authModal.showAuthModal(action);
      }
    },
    [session, authModal]
  );

  return { executeAuthenticatedAction };
}
