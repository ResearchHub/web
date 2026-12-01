import { Metadata } from 'next';
import { Courier_Prime, Instrument_Serif } from 'next/font/google';
import { buildOpenGraphMetadata, SITE_CONFIG } from '@/lib/metadata';
import { LostlightShell } from './components/LostlightShell';
import './lostlight.css';

// The page's two faces: Instrument Serif for headlines and numerals (with a
// true italic for the headline's last words), and Courier Prime for labels,
// typewritten as on a plate's envelope.
const display = Instrument_Serif({
  subsets: ['latin'],
  weight: '400',
  style: ['normal', 'italic'],
  variable: '--font-lostlight-display',
  display: 'swap',
});
const label = Courier_Prime({
  subsets: ['latin'],
  weight: ['400', '700'],
  variable: '--font-lostlight-label',
  display: 'swap',
});
const FONTS = `${display.variable} ${label.variable}`;

export const metadata: Metadata = {
  ...buildOpenGraphMetadata({
    title: 'Lost Light: The Sky Before Satellites',
    description:
      'In 1950 a glass plate caught nine points of light seen on no other picture of that sky. Project Lost Light rewards teams who search other old plates to find out what they were.',
    url: '/lostlight',
    // At launch: the page's own hero at 1200×630, with no amount in it.
    // image: '/lostlight/og.jpg',
  }),
  title: {
    default: 'Project Lost Light: request for proposals',
    template: `%s | ${SITE_CONFIG.name}`,
  },
  // TODO(launch): remove once the RFP is live and its `productionPostId` is set.
  robots: { index: false, follow: false },
};

export default function LostlightLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <LostlightShell fontClassName={FONTS}>{children}</LostlightShell>;
}
