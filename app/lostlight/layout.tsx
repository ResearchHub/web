import { Metadata } from 'next';
import { Barlow_Condensed, Rubik } from 'next/font/google';
import { buildOpenGraphMetadata, SITE_CONFIG } from '@/lib/metadata';
import { LostlightShell } from './components/LostlightShell';
import './lostlight.css';

// The page's two faces: Rubik for headlines and numerals, a heavy geometric
// sans with soft corners (emphasis is colour, not italic), and Barlow
// Condensed for labels, uppercase as on an infographic.
const display = Rubik({
  subsets: ['latin'],
  weight: ['500', '700', '800'],
  variable: '--font-lostlight-display',
  display: 'swap',
});
const label = Barlow_Condensed({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-lostlight-label',
  display: 'swap',
});
const FONTS = `${display.variable} ${label.variable}`;

export const metadata: Metadata = {
  ...buildOpenGraphMetadata({
    title: 'Lost Light: The Sky Before Satellites',
    description:
      'In 1950 a glass plate caught nine points of light seen on no other picture of that sky. Project Lost Light is an open challenge with $150,000 in prizes for teams who search other old plates to find out what they were.',
    url: '/lostlight',
    image: '/lostlight/og.jpg',
  }),
  title: {
    default: 'Project Lost Light: a $150,000 open challenge',
    template: `%s | ${SITE_CONFIG.name}`,
  },
};

export default function LostlightLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <LostlightShell fontClassName={FONTS}>{children}</LostlightShell>;
}
