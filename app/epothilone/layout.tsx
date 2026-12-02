import { Metadata } from 'next';
import { JetBrains_Mono, Spectral } from 'next/font/google';
import { buildOpenGraphMetadata, SITE_CONFIG } from '@/lib/metadata';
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
    // At launch: the page's own hero at 1200×630, with no amount in it.
    // image: '/epothilone/og.jpg',
  }),
  title: {
    default: 'Epothilone B and anesthetic sensitivity: request for proposals',
    template: `%s | ${SITE_CONFIG.name}`,
  },
  // TODO(launch): remove once the RFP is live and its `productionPostId` is set.
  robots: { index: false, follow: false },
};

export default function EpothiloneLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <EpothiloneShell fontClassName={FONTS}>{children}</EpothiloneShell>;
}
