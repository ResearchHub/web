import { Metadata } from 'next';
import { Cutive_Mono, DM_Serif_Display } from 'next/font/google';
import { buildOpenGraphMetadata, SITE_CONFIG } from '@/lib/metadata';
import { SiteFooter } from '@/app/layouts/components/SiteFooter';
import { GenericsShell } from './components/GenericsShell';
import './generics.css';

// The page's two faces, used by no other RFP landing page: an apothecary's
// display serif for headlines and numerals, and a typewritten face for
// labels. Body text and controls stay in Geist.
const display = DM_Serif_Display({
  subsets: ['latin'],
  weight: '400',
  style: ['normal', 'italic'],
  variable: '--font-generics-display',
  display: 'swap',
});
const label = Cutive_Mono({
  subsets: ['latin'],
  weight: '400',
  variable: '--font-generics-label',
  display: 'swap',
});
const FONTS = `${display.variable} ${label.variable}`;

export const metadata: Metadata = {
  ...buildOpenGraphMetadata({
    title: 'Test the drugs whose patents have expired.',
    description:
      'When a drug’s patent expires, companies have little reason to pay to test it for a new use. This call funds clinical trials of off-patent drugs, starting with rapamycin.',
    url: '/generics',
    // At launch: the page's own hero at 1200×630, with no amount in it.
    // image: '/generics/og.jpg',
  }),
  title: {
    default: 'Off-patent drug trials: request for proposals',
    template: `%s | ${SITE_CONFIG.name}`,
  },
  // TODO(launch): remove once the RFP is live and its `productionPostId` is set.
  robots: { index: false, follow: false },
};

export default function GenericsLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <>
      <GenericsShell fontClassName={FONTS}>{children}</GenericsShell>
      {/* The site's footer, as on every page; the call's own credit line is above it. */}
      <SiteFooter />
    </>
  );
}
