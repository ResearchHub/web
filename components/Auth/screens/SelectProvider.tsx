import { faXTwitter } from '@fortawesome/free-brands-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { KeyRound } from 'lucide-react';
import { signIn } from 'next-auth/react';
import { AuthService } from '@/services/auth.service';
import { ApiError } from '@/services/types/api';
import { isValidEmail } from '@/utils/validation';
import { isPasskeyCancelled } from '@/utils/webauthn';
import { useAutoFocus } from '@/hooks/useAutoFocus';
import { usePasskeyLogin, usePasskeySupport } from '@/hooks/usePasskeys';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import AnalyticsService, { LogEvent } from '@/services/analytics.service';
import { useReferral } from '@/contexts/ReferralContext';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/form/Input';
import { AuthScreenHeader } from './AuthScreenHeader';

interface SelectProviderProps {
  onContinue: () => void;
  onSignup: () => void;
  /** The account exists, but its email was never verified. */
  onUnverified: () => void;
  email: string;
  setEmail: (email: string) => void;
  isLoading: boolean;
  error: string | null;
  setError: (error: string | null) => void;
  showHeader?: boolean;
  setIsLoading?: (isLoading: boolean) => void;
  /** URL to redirect to after OAuth login */
  callbackUrl?: string;
  /** Why to sign in now, in place of the usual line under the heading; alone without one. */
  reason?: string;
  onClose?: () => void;
  onSuccess?: () => void;
}

export default function SelectProvider({
  onContinue,
  onSignup,
  onUnverified,
  email,
  setEmail,
  isLoading,
  error,
  setError,
  showHeader = true,
  setIsLoading,
  callbackUrl,
  reason,
  onClose,
  onSuccess,
}: SelectProviderProps) {
  // Not on a phone, where the keyboard would cover the Google and X buttons below.
  const isPhone = useMediaQuery('(pointer: coarse)');
  const emailInputRef = useAutoFocus<HTMLInputElement>(isPhone === false);
  const { referralCode } = useReferral();
  const isPasskeySupported = usePasskeySupport();
  const { authenticate } = usePasskeyLogin();

  const handlePasskeySignIn = async () => {
    setError(null);
    setIsLoading?.(true);
    let shouldResetLoading = true;

    try {
      const authToken = await authenticate();
      const result = await signIn('credentials', { authToken, redirect: false });

      // Check `ok`, not `error`: next-auth reads `error` from the callback URL, which can
      // still carry `?error=` from an earlier failed Google or X attempt.
      if (!result?.ok) {
        setError('Login failed');
        return;
      }

      shouldResetLoading = false;
      onSuccess?.();
      onClose?.();
    } catch (err) {
      if (!isPasskeyCancelled(err)) {
        setError('Passkey sign-in failed. Try again, or continue with your email.');
      }
    } finally {
      if (shouldResetLoading) {
        setIsLoading?.(false);
      }
    }
  };

  const handleCheckAccount = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!isValidEmail(email)) {
      setError('Please enter a valid email');
      return;
    }

    setError(null);
    setIsLoading?.(true);

    try {
      const response = await AuthService.checkAccount(email);

      if (response.exists) {
        if (response.auth === 'google' || response.auth === 'x_oauth2') {
          handleSocialSignIn(response.auth === 'google' ? 'google' : 'x');
        } else if (response.is_verified) {
          onContinue();
        } else {
          onUnverified();
        }
      } else {
        onSignup();
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'An error occurred');
    } finally {
      setIsLoading?.(false);
    }
  };

  const handleSocialSignIn = (provider: 'google' | 'x') => {
    if (provider === 'google') {
      AnalyticsService.logEvent(LogEvent.AUTH_VIA_GOOGLE_INITIATED).catch((analyticsError) => {
        console.error('Analytics failed:', analyticsError);
      });
    }

    const searchParams = new URLSearchParams(window.location.search);
    const originalCallbackUrl = callbackUrl || searchParams.get('callbackUrl') || '/';

    let finalCallbackUrl = originalCallbackUrl;

    if (referralCode) {
      const referralUrl = new URL('/referral/join/apply-referral-code', window.location.origin);
      referralUrl.searchParams.set('refr', referralCode);
      referralUrl.searchParams.set('redirect', originalCallbackUrl);
      finalCallbackUrl = referralUrl.toString();
    }

    void signIn(provider, { callbackUrl: finalCallbackUrl });
  };

  return (
    <div>
      {showHeader ? (
        <AuthScreenHeader
          title="Log in or sign up"
          subtitle={reason ?? 'Fund, publish and review open science.'}
        />
      ) : (
        reason && <p className="mb-6 text-[15px] leading-relaxed text-gray-600">{reason}</p>
      )}

      {error && <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-lg">{error}</div>}

      <form onSubmit={handleCheckAccount}>
        <Input
          type="email"
          id="auth-email"
          label="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="name@institution.org"
          autoCapitalize="none"
          autoComplete="email"
          className="h-12"
          wrapperClassName="mb-4"
          ref={emailInputRef}
          data-testid="auth-email-input"
        />

        <Button
          type="submit"
          disabled={isLoading}
          className="w-full"
          size="lg"
          data-testid="auth-email-continue"
        >
          {isLoading ? 'Loading...' : 'Continue'}
        </Button>

        <div className="my-6 flex items-center gap-3 text-sm text-gray-500">
          <span className="h-px flex-1 bg-gray-200" />
          or
          <span className="h-px flex-1 bg-gray-200" />
        </div>

        <Button
          type="button"
          variant="outlined"
          size="lg"
          onClick={() => handleSocialSignIn('google')}
          className="w-full gap-2.5 font-semibold text-gray-900"
        >
          <svg className="w-5 h-5" aria-hidden="true" viewBox="0 0 24 24">
            <path
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              fill="#4285F4"
            />
            <path
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              fill="#34A853"
            />
            <path
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              fill="#FBBC05"
            />
            <path
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              fill="#EA4335"
            />
          </svg>
          Continue with Google
        </Button>
        <Button
          type="button"
          variant="outlined"
          size="lg"
          onClick={() => handleSocialSignIn('x')}
          className="mt-3 w-full gap-2.5 font-semibold text-gray-900"
        >
          <FontAwesomeIcon icon={faXTwitter} className="h-5 w-5" />
          Continue with X
        </Button>
        {isPasskeySupported && (
          <Button
            type="button"
            variant="outlined"
            size="lg"
            onClick={handlePasskeySignIn}
            disabled={isLoading}
            className="mt-3 w-full gap-2.5 font-semibold text-gray-900"
            data-testid="auth-passkey-continue"
          >
            <KeyRound className="h-5 w-5" />
            Continue with passkey
          </Button>
        )}
      </form>
    </div>
  );
}
