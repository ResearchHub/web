import { Metadata } from 'next';
import { Alegreya, Azeret_Mono } from 'next/font/google';
import { buildOpenGraphMetadata, SITE_CONFIG } from '@/lib/metadata';
import { SiteFooter } from '@/app/layouts/components/SiteFooter';
import { MegalithsShell } from './components/MegalithsShell';
import './megaliths.css';

// The page's two faces: Alegreya for headlines and numerals (a calligraphic
// serif cut like an inscription, with a true italic for the headline's last
// word), and Azeret Mono for labels, as on a specimen tag.
const display = Alegreya({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  style: ['normal', 'italic'],
  variable: '--font-megaliths-display',
  display: 'swap',
});
const label = Azeret_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-megaliths-label',
  display: 'swap',
});
const FONTS = `${display.variable} ${label.variable}`;

export const metadata: Metadata = {
  ...buildOpenGraphMetadata({
    title: 'Were the megaliths carved, or cast?',
    description:
      'Most archaeologists hold that the great stones were quarried, carved and moved; a minority argue some were cast in place. The Athanatos Foundation funds studies that might help decide it, either way.',
    url: '/megaliths',
    // At launch: the page's own hero at 1200×630, with no amount in it.
    // image: '/megaliths/og.jpg',
  }),
  title: {
    default: 'Cast or Carved: request for proposals',
    template: `%s | ${SITE_CONFIG.name}`,
  },
  // TODO(launch): remove once the RFP is live and its `productionPostId` is set.
  robots: { index: false, follow: false },
};

export default function MegalithsLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <>
      <MegalithsShell fontClassName={FONTS}>{children}</MegalithsShell>
      {/* The site's footer, as on every page; the call's own credit line is above it. */}
      <SiteFooter />
    </>
  );
}
