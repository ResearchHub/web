'use client';

import { useEffect, useTransition } from 'react';
import Link from 'next/link';
import { PageLayout } from '@/app/layouts/PageLayout';
import { PageMessage } from '@/components/PageMessage';
import { Button } from '@/components/ui/Button';

interface ErrorPageProps {
  error: Error & { digest?: string };
  /** Asks the server for the page again (`reset` would only draw the same failure). */
  retry: () => void;
}

const ErrorPage = ({ error, retry }: ErrorPageProps) => {
  const [isRetrying, startRetry] = useTransition();

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <PageLayout>
      {/* A page that failed before it had a title leaves the tab without one. */}
      <title>This page didn’t load | ResearchHub</title>
      <PageMessage
        title="This page didn’t load"
        text="Something went wrong on our side. Trying again usually fixes it."
      >
        <Button onClick={() => startRetry(retry)} disabled={isRetrying}>
          {isRetrying ? 'Trying again…' : 'Try again'}
        </Button>
        <Button variant="outlined" asChild>
          <Link href="/">Go to homepage</Link>
        </Button>
      </PageMessage>
    </PageLayout>
  );
};

export default ErrorPage;
