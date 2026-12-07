import { Metadata } from 'next';
import { cookies } from 'next/headers';
import { buildOpenGraphMetadata } from '@/lib/metadata';
import { HomePage } from '@/components/Home/HomePage';
import { HERO_HIDDEN_COOKIE } from '@/components/Home/hero/heroHidden';

export const metadata: Metadata = buildOpenGraphMetadata({
  title: 'Open Science Community & Research Platform',
  description:
    'ResearchHub is a collaborative platform for sharing, reviewing, and funding scientific research. Join the open science community.',
  url: '/',
});

/**
 * What `/` serves a signed-in member: the homepage, without the ResearchHub
 * Process. proxy.ts sends visitors to the landing page instead. The feed is
 * at `/activity`. The cookie is read here so a member who closed the hero
 * band gets a page drawn without it.
 */
export default async function MemberHomePage() {
  const heroHidden = (await cookies()).has(HERO_HIDDEN_COOKIE);
  return <HomePage audience="member" heroHidden={heroHidden} />;
}
