import { Metadata } from 'next';
import { buildOpenGraphMetadata } from '@/lib/metadata';
import { HomePage } from '@/components/Home/HomePage';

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
export default function MemberHomePage() {
  return <HomePage audience="member" />;
}
