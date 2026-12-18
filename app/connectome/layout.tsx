import { Metadata } from 'next';
import { Red_Hat_Display, Red_Hat_Mono } from 'next/font/google';
import { buildOpenGraphMetadata, SITE_CONFIG } from '@/lib/metadata';
import { SiteFooter } from '@/app/layouts/components/SiteFooter';
import { ConnectomeShell } from './components/ConnectomeShell';
import './connectome.css';

// The page's two faces, used by no other RFP landing page: Red Hat Display
// for headlines and numerals, Red Hat Mono for labels. Body text and
// controls stay in Geist.
const display = Red_Hat_Display({
  subsets: ['latin'],
  style: ['normal', 'italic'],
  variable: '--font-connectome-display',
  display: 'swap',
});
const label = Red_Hat_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-connectome-label',
  display: 'swap',
});
const FONTS = `${display.variable} ${label.variable}`;

export const metadata: Metadata = {
  ...buildOpenGraphMetadata({
    title: 'Map every wire of a mammal’s brain.',
    description:
      'A fruit fly’s whole brain has been mapped, nerve cell by nerve cell. No mammal’s has. This call funds the next step: the Etruscan shrew, the smallest mammal.',
    url: '/connectome',
    // At launch: the page's own hero at 1200×630, with no amount in it.
    // image: '/connectome/og.jpg',
  }),
  title: {
    default: 'Shrew Connectome: request for proposals',
    template: `%s | ${SITE_CONFIG.name}`,
  },
  // TODO(launch): remove once the RFP is live and its `productionPostId` is set.
  robots: { index: false, follow: false },
};

export default function ConnectomeLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <>
      <ConnectomeShell fontClassName={FONTS}>{children}</ConnectomeShell>
      {/* The site's footer, as on every page; the call's own credit line is above it. */}
      <SiteFooter />
    </>
  );
}
