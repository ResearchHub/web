import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { useResendVerification } from '@/hooks/useAuth';
import { AuthScreenHeader } from './AuthScreenHeader';

interface VerifyEmailProps {
  email: string;
  /** False for an account made earlier whose email was never verified: it needs a new link. */
  isLinkSent: boolean;
  onLinkSent: () => void;
  /** For someone who opened the link in another browser, which signed them in only there. */
  onLogin: () => void;
  onBack: () => void;
}

export default function VerifyEmail({
  email,
  isLinkSent,
  onLinkSent,
  onLogin,
  onBack,
}: Readonly<VerifyEmailProps>) {
  const { resend, isLoading, error } = useResendVerification();
  const [wasResent, setWasResent] = useState(false);

  const sendLink = async () => {
    if (!(await resend(email))) return;
    // A first link for an old account is the one being waited for; after that it's a second one.
    if (isLinkSent) setWasResent(true);
    else onLinkSent();
  };

  const errorBox = error && (
    <div role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-red-700">
      {error}
    </div>
  );

  if (!isLinkSent) {
    return (
      <div>
        <AuthScreenHeader
          title="Verify your email"
          subtitle={
            <>
              <strong className="text-gray-900">{email}</strong> has an account that was never
              verified. We'll send you a new link.
            </>
          }
          onBack={onBack}
        />
        {errorBox}
        <Button onClick={sendLink} disabled={isLoading} size="lg" className="w-full">
          {isLoading ? 'Sending...' : 'Send verification link'}
        </Button>
      </div>
    );
  }

  let resendLabel = 'Resend the email';
  if (wasResent) resendLabel = 'Sent again';
  else if (isLoading) resendLabel = 'Sending...';

  return (
    <div>
      <AuthScreenHeader
        title="Check your email"
        subtitle={
          <>
            We sent a verification link to <strong className="text-gray-900">{email}</strong>. Open
            it to finish signing up.
          </>
        }
      />
      {errorBox}
      <Button
        onClick={sendLink}
        disabled={isLoading || wasResent}
        variant="outlined"
        size="lg"
        className="w-full"
      >
        {resendLabel}
      </Button>
      <p className="mt-4 text-sm text-gray-600">
        {wasResent && 'Check your spam folder too. '}
        Opened the link somewhere else?{' '}
        <Button type="button" variant="link" onClick={onLogin} className="h-auto p-0 text-sm">
          Log in here
        </Button>
      </p>
    </div>
  );
}
