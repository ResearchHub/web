import { Metadata } from 'next';
import { JetBrains_Mono, Spectral } from 'next/font/google';
import { buildOpenGraphMetadata, SITE_CONFIG } from '@/lib/metadata';
import { SiteFooter } from '@/app/layouts/components/SiteFooter';
import { EpothiloneShell } from './components/EpothiloneShell';
import './epothilone.css';

// The page's two faces: Spectral, a fine book serif, for headlines and
// numerals, and JetBrains Mono for labels. Body text and controls stay in Geist.
const display = Spectral({
  subsets: ['latin'],
  weight: ['300', '400', '500'],
  style: ['normal', 'italic'],
  variable: '--font-epothilone-display',
  display: 'swap',
});
const label = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-epothilone-label',
  display: 'swap',
});
const FONTS = `${display.variable} ${label.variable}`;

export const metadata: Metadata = {
  ...buildOpenGraphMetadata({
    title: 'Does epothilone B change anesthesia?',
    description:
      'Rodents given epothilone B took longer to go under isoflurane in two studies from one laboratory. This call funds small, independent studies that could strengthen or challenge that finding.',
    url: '/epothilone',
    image: '/epothilone/og.jpg',
  }),
  title: {
    default: 'Epothilone B and anesthetic sensitivity: request for proposals',
    template: `%s | ${SITE_CONFIG.name}`,
  },
};

export default function EpothiloneLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <>
      <EpothiloneShell fontClassName={FONTS}>{children}</EpothiloneShell>
      {/* The site's footer, as on every page; the call's own credit line is above it. */}
      <SiteFooter />
    </>
  );
}
