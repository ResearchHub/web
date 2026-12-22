import { Metadata } from 'next';
import Link from 'next/link';
import { PageLayout } from '@/app/layouts/PageLayout';
import { PageMessage } from '@/components/PageMessage';
import { Button } from '@/components/ui/Button';
import { buildOpenGraphMetadata } from '@/lib/metadata';

export const metadata: Metadata = buildOpenGraphMetadata({
  title: 'Page Not Found',
  description: 'The page you are looking for does not exist.',
  url: '/404',
});

const NotFoundPage = () => {
  return (
    <PageLayout>
      <PageMessage title="We can’t find that page" text="It may have moved, or been taken down.">
        <Button variant="outlined" asChild>
          <Link href="/proposals">Browse proposals</Link>
        </Button>
        <Button variant="outlined" asChild>
          <Link href="/fund">Browse RFPs</Link>
        </Button>
        <Button variant="outlined" asChild>
          <Link href="/">Go to homepage</Link>
        </Button>
      </PageMessage>
    </PageLayout>
  );
};

export default NotFoundPage;
