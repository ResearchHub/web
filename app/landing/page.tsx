import { Metadata } from 'next';
import { cookies } from 'next/headers';
import { buildOpenGraphMetadata } from '@/lib/metadata';
import { HomePage } from '@/components/Home/HomePage';
import { SCICON_STRIP_CLOSED_COOKIE } from '@/constants/scicon';

export const metadata: Metadata = buildOpenGraphMetadata({
  title: 'What question should science answer next?',
  description:
    'Say what you want to fund, or what you need funding to study. ResearchHub drafts the request for proposals (RFP) or the proposal from that one sentence.',
  url: '/',
});

/** What `/` serves a signed-out visitor; proxy.ts sends them here and members to app/page.tsx. */
export default async function LandingPage() {
  const sciconClosed = (await cookies()).has(SCICON_STRIP_CLOSED_COOKIE);
  return <HomePage audience="visitor" sciconClosed={sciconClosed} />;
}
