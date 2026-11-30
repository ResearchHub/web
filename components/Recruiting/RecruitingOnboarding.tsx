'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/form/Checkbox';
import { Input } from '@/components/ui/form/Input';
import { Textarea } from '@/components/ui/form/Textarea';
import { useUser } from '@/contexts/UserContext';
import {
  useRecruitingAccess,
  useRecruitingOnboarding,
  type RecruitingOnboardingErrors,
  type RecruitingOnboardingField,
} from '@/hooks/useRecruitingAccess';
import { RECRUITING_ONBOARDING_LIMITS } from '@/types/recruiting';
import { clearReturnPath } from '@/utils/authReturn';
import { cn } from '@/utils/styles';
import {
  RecruitingAccessFailed,
  RecruitingNotAvailable,
  RecruitingOnboardingSkeleton,
} from './RecruitingStates';
import { PRODUCT_SHORT_NAME } from './productName';
import { RecruitingPlainTopBar } from './RecruitingTopBar';
import {
  RECRUITING_ONBOARDING_PATH,
  RECRUITING_SEARCH_PATH,
  safeRecruitingNext,
  signInHref,
} from './recruitingRoutes';

/**
 * `/recruiting/onboarding`: one screen, asked once per account, before the
 * tool opens. An account that is already set up goes straight on to the tool
 * (or to `?next=`, a path in the tool); one that cannot use Scientist Finder sees
 * the not-available page.
 */
export function RecruitingOnboarding() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const rawNext = searchParams?.get('next') ?? null;
  const next = safeRecruitingNext(rawNext) ?? RECRUITING_SEARCH_PATH;
  const { status: sessionStatus } = useSession();
  const { user, isLoading } = useUser();
  const signedIn = sessionStatus === 'authenticated';
  const access = useRecruitingAccess(signedIn);

  useEffect(() => {
    if (sessionStatus !== 'unauthenticated') return;
    const query = rawNext ? `?next=${encodeURIComponent(rawNext)}` : '';
    router.replace(signInHref(`${pathname ?? RECRUITING_ONBOARDING_PATH}${query}`));
  }, [sessionStatus, router, pathname, rawNext]);

  useEffect(() => {
    if (signedIn) clearReturnPath();
  }, [signedIn]);

  useEffect(() => {
    if (access.status === 'ready') router.replace(next);
  }, [access.status, router, next]);

  if (access.status === 'unavailable') return <RecruitingNotAvailable />;
  if (access.status === 'error') return <RecruitingAccessFailed onRetry={access.retry} />;
  if (access.status !== 'needs_onboarding' || isLoading || user == null) {
    return <RecruitingOnboardingSkeleton />;
  }

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <RecruitingPlainTopBar user={user} />
      <main className="mx-auto w-full max-w-[480px] px-4 pb-16 pt-10 tablet:pt-16">
        <OnboardingForm onAccess={access.setAccess} />
      </main>
    </div>
  );
}

const FIELD_IDS: Record<RecruitingOnboardingField, string> = {
  company: 'recruiting-onboarding-company',
  hiringFocus: 'recruiting-onboarding-hiring-focus',
  acceptTerms: 'recruiting-onboarding-terms',
};

const errorId = (field: RecruitingOnboardingField) => `${FIELD_IDS[field]}-error`;

function validate(
  company: string,
  hiringFocus: string,
  acceptTerms: boolean
): RecruitingOnboardingErrors {
  const errors: RecruitingOnboardingErrors = {};
  if (!company.trim()) errors.company = 'Enter your company name.';
  if (!hiringFocus.trim()) errors.hiringFocus = 'Say what you hire for.';
  if (!acceptTerms) {
    errors.acceptTerms = 'Accept the Terms of Service and Privacy Policy to continue.';
  }
  return errors;
}

const FIELD_ORDER: RecruitingOnboardingField[] = ['company', 'hiringFocus', 'acceptTerms'];

function OnboardingForm({
  onAccess,
}: {
  readonly onAccess: Parameters<typeof useRecruitingOnboarding>[0];
}) {
  const [company, setCompany] = useState('');
  const [hiringFocus, setHiringFocus] = useState('');
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<RecruitingOnboardingErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const { submitting, submit } = useRecruitingOnboarding(onAccess);

  const focusFirstError = (errors: RecruitingOnboardingErrors) => {
    const first = FIELD_ORDER.find((field) => errors[field]);
    if (first) formRef.current?.querySelector<HTMLElement>(`#${FIELD_IDS[first]}`)?.focus();
  };

  const clearError = (field: RecruitingOnboardingField) =>
    setFieldErrors((prev) => (prev[field] ? { ...prev, [field]: undefined } : prev));

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (submitting) return;
    setFormError(null);
    const errors = validate(company, hiringFocus, acceptTerms);
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      focusFirstError(errors);
      return;
    }
    const outcome = await submit({
      company: company.trim(),
      hiringFocus: hiringFocus.trim(),
      acceptTerms,
    });
    if (outcome.ok) return; // The page moves on once the access says ready.
    if (outcome.reason === 'invalid') {
      setFieldErrors(outcome.fieldErrors);
      focusFirstError(outcome.fieldErrors);
    } else if (outcome.reason === 'unavailable') {
      // Refused outright: the page shows what an account that cannot use Scientist Finder sees.
      onAccess('unavailable', null);
    } else {
      setFormError(outcome.message ?? 'Couldn’t save your details. Please try again.');
    }
  };

  const describedBy = (field: RecruitingOnboardingField, hintId?: string) =>
    [hintId, fieldErrors[field] ? errorId(field) : null].filter(Boolean).join(' ') || undefined;

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight text-gray-900">
        Set up {PRODUCT_SHORT_NAME}
      </h1>
      <p className="mt-2 text-sm text-gray-600">
        Tell us who you recruit for. You only need to do this once.
      </p>

      <form ref={formRef} noValidate onSubmit={handleSubmit} className="mt-8 space-y-6">
        <div>
          <Input
            id={FIELD_IDS.company}
            label="Company name"
            required
            autoComplete="organization"
            value={company}
            maxLength={RECRUITING_ONBOARDING_LIMITS.company}
            onChange={(event) => {
              setCompany(event.target.value);
              clearError('company');
            }}
            aria-invalid={fieldErrors.company ? true : undefined}
            aria-describedby={describedBy('company')}
            className={cn('h-11', fieldErrors.company && 'border-red-500')}
          />
          <FieldError field="company" message={fieldErrors.company} />
        </div>

        <div>
          <label
            htmlFor={FIELD_IDS.hiringFocus}
            className="mb-1 block text-sm font-semibold text-gray-700"
          >
            What you hire for <span className="text-gray-700">*</span>
          </label>
          <p id={`${FIELD_IDS.hiringFocus}-hint`} className="mb-2 text-xs text-gray-500">
            The roles, fields or seniority you recruit for.
          </p>
          <Textarea
            id={FIELD_IDS.hiringFocus}
            required
            rows={3}
            value={hiringFocus}
            maxLength={RECRUITING_ONBOARDING_LIMITS.hiringFocus}
            onChange={(event) => {
              setHiringFocus(event.target.value);
              clearError('hiringFocus');
            }}
            aria-invalid={fieldErrors.hiringFocus ? true : undefined}
            aria-describedby={describedBy('hiringFocus', `${FIELD_IDS.hiringFocus}-hint`)}
            className={cn(fieldErrors.hiringFocus && 'border-red-500')}
          />
          <FieldError field="hiringFocus" message={fieldErrors.hiringFocus} />
        </div>

        <div>
          <div className="flex items-start gap-2">
            <Checkbox
              id={FIELD_IDS.acceptTerms}
              required
              checked={acceptTerms}
              onCheckedChange={(checked) => {
                setAcceptTerms(checked);
                clearError('acceptTerms');
              }}
              aria-invalid={fieldErrors.acceptTerms ? true : undefined}
              aria-describedby={describedBy('acceptTerms')}
              className="pt-0.5"
            />
            <label htmlFor={FIELD_IDS.acceptTerms} className="text-sm text-gray-700">
              I agree to the <NewTabLink href="/tos">Terms of Service</NewTabLink> and the{' '}
              <NewTabLink href="/privacy">Privacy Policy</NewTabLink>.
            </label>
          </div>
          <FieldError field="acceptTerms" message={fieldErrors.acceptTerms} />
        </div>

        {formError && (
          <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {formError}
          </p>
        )}

        <Button type="submit" disabled={submitting} className="w-full">
          {submitting ? 'Saving…' : 'Continue'}
        </Button>
      </form>
    </>
  );
}

function FieldError({
  field,
  message,
}: {
  readonly field: RecruitingOnboardingField;
  readonly message: string | undefined;
}) {
  if (!message) return null;
  return (
    <p id={errorId(field)} className="mt-1 text-xs text-red-600">
      {message}
    </p>
  );
}

function NewTabLink({ href, children }: { readonly href: string; readonly children: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="rounded font-medium text-primary-600 hover:text-primary-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
    >
      {children}
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}
