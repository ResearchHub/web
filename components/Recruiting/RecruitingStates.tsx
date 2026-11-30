'use client';

import Link from 'next/link';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { useRecruitingPlan } from '@/hooks/useRecruitingPass';
import { ManageBillingButton } from './pass/ManageBilling';
import { PRODUCT_NAME, PRODUCT_SHORT_NAME } from './productName';
import { ProductName } from './RecruitingTopBar';

/**
 * Signed in, but Scientist Finder is not open to this account (the API's 403).
 * One that is still being charged can reach its billing from here, the only
 * page of the tool it can see.
 */
export function RecruitingNotAvailable() {
  const { plan } = useRecruitingPlan();
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <header className="flex h-12 shrink-0 items-center border-b border-gray-200 px-4">
        <ProductName />
      </header>
      <main className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
        <h1 className="text-lg font-semibold text-gray-900">
          {PRODUCT_SHORT_NAME} isn’t available for this account yet.
        </h1>
        <p className="max-w-md text-sm text-gray-600">
          {PRODUCT_NAME} is open to a limited set of accounts for now.
        </p>
        {plan?.subscription != null && (
          <>
            <p className="max-w-md text-sm text-gray-600">
              This account has a subscription to the pass. You can cancel it from your billing page.
            </p>
            <ManageBillingButton className="mt-1" />
          </>
        )}
        <Link
          href="/"
          className="mt-2 rounded text-sm font-medium text-primary-600 hover:text-primary-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
        >
          Back to ResearchHub
        </Link>
      </main>
    </div>
  );
}

/** A search that does not exist, was deleted, or is someone else's. */
export function SearchNotFound({ onNewSearch }: { readonly onNewSearch: () => void }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
      <h1 className="text-lg font-semibold text-gray-900">This search doesn’t exist.</h1>
      <p className="max-w-md text-sm text-gray-600">
        It may have been deleted, or the link may be wrong.
      </p>
      <Button size="sm" onClick={onNewSearch} className="mt-2 gap-1.5">
        <Plus className="h-4 w-4" aria-hidden="true" />
        New search
      </Button>
    </div>
  );
}

/** The search could not be loaded for a reason other than access. */
export function SearchLoadFailed({ onRetry }: { readonly onRetry: () => void }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
      <p className="text-sm text-gray-600">Couldn’t load this search.</p>
      <Button variant="outlined" size="sm" onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}

/** The whole tool's bones, while who is signed in is still being found out. */
export function RecruitingShellSkeleton() {
  return (
    <div className="flex h-dvh flex-col bg-white" aria-busy="true">
      <div className="flex h-12 shrink-0 items-center gap-3 border-b border-gray-200 px-4">
        <ProductName compact />
        <Skeleton className="h-6 w-24" />
        <Skeleton className="h-8 w-28" />
        <div className="flex-1" />
        <Skeleton className="h-7 w-7 rounded-full" />
      </div>
      <div className="mx-auto w-full max-w-[680px] flex-1 px-6 pt-[20vh]">
        <Skeleton className="mx-auto h-6 w-64" />
        <Skeleton className="mx-auto mt-3 h-4 w-96 max-w-full" />
        <Skeleton className="mt-6 h-28 w-full rounded-2xl" />
      </div>
    </div>
  );
}

/** Whether this account may use Scientist Finder could not be checked. */
export function RecruitingAccessFailed({ onRetry }: { readonly onRetry: () => void }) {
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <header className="flex h-12 shrink-0 items-center border-b border-gray-200 px-4">
        <ProductName />
      </header>
      <main className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
        <h1 className="text-lg font-semibold text-gray-900">Couldn’t open {PRODUCT_SHORT_NAME}.</h1>
        <p className="max-w-md text-sm text-gray-600">
          Something went wrong while checking your account. Please try again.
        </p>
        <Button variant="outlined" size="sm" onClick={onRetry} className="mt-2">
          Try again
        </Button>
      </main>
    </div>
  );
}

/** The onboarding screen's bones, while the account is being checked. */
export function RecruitingOnboardingSkeleton() {
  return (
    <div className="flex min-h-screen flex-col bg-white" aria-busy="true">
      <div className="flex h-12 shrink-0 items-center gap-3 border-b border-gray-200 px-4">
        <ProductName />
        <div className="flex-1" />
        <Skeleton className="h-7 w-7 rounded-full" />
      </div>
      <div className="mx-auto w-full max-w-[480px] px-4 pt-12 tablet:pt-20">
        <Skeleton className="h-7 w-56" />
        <Skeleton className="mt-3 h-4 w-80 max-w-full" />
        <Skeleton className="mt-8 h-4 w-32" />
        <Skeleton className="mt-2 h-11 w-full" />
        <Skeleton className="mt-6 h-4 w-40" />
        <Skeleton className="mt-2 h-24 w-full" />
        <Skeleton className="mt-6 h-4 w-72 max-w-full" />
        <Skeleton className="mt-8 h-10 w-full" />
      </div>
    </div>
  );
}
