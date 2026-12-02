import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { HERO_IDS, type HeroId } from '../../art/heroes';
import { Hero } from '../../components/Hero';
import { rfpView } from '../../data/rfp';

export const metadata: Metadata = {
  title: 'Epothilone: hero option',
  robots: { index: false, follow: false },
};

/**
 * Design review: one hero option on its own, with nothing under it. The
 * options' contact sheet (`/epothilone/heroes`) frames these.
 */
export default async function EpothiloneHeroPage({
  params,
}: {
  params: Promise<{ hero: string }>;
}) {
  const { hero } = await params;
  if (!(HERO_IDS as readonly string[]).includes(hero)) notFound();
  return <Hero rfp={rfpView(null)} hero={hero as HeroId} />;
}
