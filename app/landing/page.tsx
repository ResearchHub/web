import { Metadata } from 'next';
import { buildOpenGraphMetadata } from '@/lib/metadata';
import { HomePage } from '@/components/Home/HomePage';

export const metadata: Metadata = buildOpenGraphMetadata({
  title: 'Fund research. Or get yours funded.',
  description:
    'Say what you want to fund, or what you need funding to study. ResearchHub drafts the request for proposals (RFP) or the proposal from that one sentence.',
  url: '/',
});

/** What `/` serves a signed-out visitor; proxy.ts sends them here and members to app/page.tsx. */
export default function LandingPage() {
  return <HomePage audience="visitor" />;
}
