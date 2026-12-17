import { Metadata } from 'next';
import { buildOpenGraphMetadata } from '@/lib/metadata';
import { HomePage } from '@/components/Home/HomePage';

export const metadata: Metadata = buildOpenGraphMetadata({
  title: 'Fund the science you want answered',
  description:
    'Describe what you want science to find out. ResearchHub drafts a request for proposals (RFP) that scientists can apply to, and you fund the best plan.',
  url: '/',
});

/** What `/` serves a signed-out visitor; proxy.ts sends them here and members to app/page.tsx. */
export default function LandingPage() {
  return <HomePage audience="visitor" />;
}
