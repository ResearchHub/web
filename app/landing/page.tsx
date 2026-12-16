import { Metadata } from 'next';
import { buildOpenGraphMetadata } from '@/lib/metadata';
import { VisitorHome } from '@/components/Home/visitor/VisitorHome';

export const metadata: Metadata = buildOpenGraphMetadata({
  title: 'Fund science. Effectively.',
  description:
    'Say what you want science to solve. AI agents plan the funding, source the researchers and review their proposals. You approve every dollar.',
  url: '/',
});

/** What `/` serves a signed-out visitor; proxy.ts sends them here and members to app/page.tsx. */
export default function LandingPage() {
  return <VisitorHome />;
}
