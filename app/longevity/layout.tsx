import { Metadata } from 'next';
import { Playfair_Display, Space_Mono } from 'next/font/google';
import { buildOpenGraphMetadata, SITE_CONFIG } from '@/lib/metadata';
import { SiteFooter } from '@/app/layouts/components/SiteFooter';
import { LongevityShell } from './components/LongevityShell';
import './longevity.css';

// The page's two faces, used by no other RFP landing page: a high-contrast
// serif with a true italic for headlines and numerals, as on a drawing's
// title block, and a draughtsman's monospace for labels. Body text and
// controls stay in Geist.
const display = Playfair_Display({
  subsets: ['latin'],
  style: ['normal', 'italic'],
  variable: '--font-longevity-display',
  display: 'swap',
});
const label = Space_Mono({
  subsets: ['latin'],
  weight: ['400', '700'],
  variable: '--font-longevity-label',
  display: 'swap',
});
const FONTS = `${display.variable} ${label.variable}`;

export const metadata: Metadata = {
  ...buildOpenGraphMetadata({
    title: 'How long could a human live?',
    description:
      'The average life has doubled since 1900, but the longest on record ended in 1997. A call for research into whether that limit can move.',
    url: '/longevity',
    // At launch: the page's own hero at 1200×630, with no amount in it.
    // image: '/longevity/og.jpg',
  }),
  title: {
    default: 'Longevity: request for proposals',
    template: `%s | ${SITE_CONFIG.name}`,
  },
  // TODO(launch): remove once the RFP is live and its `productionPostId` is set.
  robots: { index: false, follow: false },
};

export default function LongevityLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <>
      <LongevityShell fontClassName={FONTS}>{children}</LongevityShell>
      {/* The site's footer, as on every page; the call's own credit line is above it. */}
      <SiteFooter />
    </>
  );
}
