import { Metadata } from 'next';
import { Cormorant, DM_Mono } from 'next/font/google';
import { buildOpenGraphMetadata, SITE_CONFIG } from '@/lib/metadata';
import { SiteFooter } from '@/app/layouts/components/SiteFooter';
import { KnotsShell } from './components/KnotsShell';
import './knots.css';

// A light old-style serif for headlines and numerals, set large; labels and
// readouts use a mono, as an instrument's display would. Body text and
// controls stay in Geist.
const serif = Cormorant({
  subsets: ['latin'],
  style: ['normal', 'italic'],
  variable: '--font-knots-serif',
  display: 'swap',
});
const mono = DM_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-knots-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  ...buildOpenGraphMetadata({
    title: 'What does a foam roller release?',
    description:
      'Some knots in the body hold for years and let go in seconds. No one has recorded that moment. An open call for letters of intent: studies that could say what such a knot is.',
    url: '/knots',
    // The page's own hero at 1200×630, for link previews.
    image: '/knots/og.jpg',
  }),
  title: {
    default: 'Knots of Existence: request for proposals',
    template: `%s | ${SITE_CONFIG.name}`,
  },
};

export default function KnotsLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <>
      <KnotsShell fontClassName={`${serif.variable} ${mono.variable}`}>{children}</KnotsShell>
      {/* The site's footer, as on every page; the call's own credit line is above it. */}
      <SiteFooter />
    </>
  );
}
