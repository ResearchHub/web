import { useState, useEffect } from 'react';
import SelectProvider from './screens/SelectProvider';
import Login from './screens/Login';
import Signup from './screens/Signup';
import VerifyEmail from './screens/VerifyEmail';
import ForgotPassword from './screens/ForgotPassword';
import { AuthScreen } from './types';
import AnalyticsService, { LogEvent } from '@/services/analytics.service';
import { rememberReturnPath } from '@/utils/authReturn';

interface AuthContentProps {
  onClose?: () => void;
  onSuccess?: () => void;
  initialError?: string | null;
  initialScreen?: AuthScreen;
  showHeader?: boolean;
  modalView?: boolean;
  /** Where Google, X and the link in an email sign-up's message come back to. */
  callbackUrl?: string;
  /** Why to sign in now, in place of the first screen's usual line. */
  reason?: string;
}

export default function AuthContent({
  onClose,
  onSuccess,
  initialError,
  initialScreen = 'SELECT_PROVIDER',
  showHeader = true,
  modalView = false,
  callbackUrl,
  reason,
}: AuthContentProps) {
  const [screen, setScreen] = useState<AuthScreen>(initialScreen);
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(initialError || null);
  /** Whether a verification link was just sent, or the account is an old one never verified. */
  const [isLinkSent, setIsLinkSent] = useState(false);

  useEffect(() => {
    if (screen === 'LOGIN') {
      AnalyticsService.logEvent(LogEvent.LOGIN_VIA_EMAIL_INITIATED);
    } else if (screen === 'SIGNUP') {
      AnalyticsService.logEvent(LogEvent.SIGNUP_VIA_EMAIL_INITIATED);
    }
  }, [screen]);

  // Google and X are told where to come back to. The link in a verification email isn't: it opens
  // /verify, which looks for the address left here.
  const goToVerifyEmail = (linkSent: boolean) => {
    const returnTo = callbackUrl ?? new URLSearchParams(window.location.search).get('callbackUrl');
    if (returnTo) rememberReturnPath(returnTo);
    setIsLinkSent(linkSent);
    setScreen('VERIFY_EMAIL');
  };

  const sharedProps = {
    onClose: onClose || (() => {}),
    onSuccess,
    email,
    setEmail,
    isLoading,
    setIsLoading,
    error,
    setError,
    showHeader,
    modalView,
    callbackUrl,
  };

  return (
    <div className="w-full">
      {screen === 'SELECT_PROVIDER' && (
        <SelectProvider
          {...sharedProps}
          onContinue={() => setScreen('LOGIN')}
          onSignup={() => setScreen('SIGNUP')}
          onUnverified={() => goToVerifyEmail(false)}
          isLoading={isLoading}
          reason={reason}
        />
      )}
      {screen === 'LOGIN' && (
        <Login
          {...sharedProps}
          onBack={() => setScreen('SELECT_PROVIDER')}
          onForgotPassword={() => setScreen('FORGOT_PASSWORD')}
        />
      )}
      {screen === 'SIGNUP' && (
        <Signup
          {...sharedProps}
          onBack={() => setScreen('SELECT_PROVIDER')}
          onVerify={() => goToVerifyEmail(true)}
        />
      )}
      {screen === 'VERIFY_EMAIL' && (
        <VerifyEmail
          email={email}
          isLinkSent={isLinkSent}
          onLinkSent={() => setIsLinkSent(true)}
          onLogin={() => setScreen('LOGIN')}
          onBack={() => setScreen('SELECT_PROVIDER')}
        />
      )}
      {screen === 'FORGOT_PASSWORD' && (
        <ForgotPassword {...sharedProps} onBack={() => setScreen('LOGIN')} />
      )}
    </div>
  );
}
