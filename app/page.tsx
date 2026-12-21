import { Metadata } from 'next';
import { cookies } from 'next/headers';
import { buildOpenGraphMetadata } from '@/lib/metadata';
import { HomePage } from '@/components/Home/HomePage';
import { SCICON_STRIP_CLOSED_COOKIE } from '@/constants/scicon';

export const metadata: Metadata = buildOpenGraphMetadata({
  title: 'Open Science Community & Research Platform',
  description:
    'ResearchHub is a collaborative platform for sharing, reviewing, and funding scientific research. Join the open science community.',
  url: '/',
});

/**
 * What `/` serves a signed-in member: the homepage, without the ResearchHub
 * Process. proxy.ts sends visitors to the landing page instead. The feed is
 * at `/activity`.
 */
export default async function MemberHomePage() {
  const sciconClosed = (await cookies()).has(SCICON_STRIP_CLOSED_COOKIE);
  return <HomePage audience="member" sciconClosed={sciconClosed} />;
}
