import { Metadata } from 'next';
import { buildOpenGraphMetadata, SITE_CONFIG } from '@/lib/metadata';
import { MorningShell } from './components/MorningShell';
import './morning.css';

import { Lora, Inconsolata } from 'next/font/google';
import { HERO, CALL_NAME } from './data/content';
const display = Lora({
  subsets: ['latin'],
  style: ['normal', 'italic'],
  variable: '--font-morning-display',
});
const label = Inconsolata({ subsets: ['latin'], variable: '--font-morning-label' });
const FONTS = display.variable + ' ' + label.variable;

export const metadata: Metadata = {
  ...buildOpenGraphMetadata({
    title: HERO.text + ' ' + HERO.emphasis,
    description: HERO.lead,
    url: '/morning',
    image: '/morning/og.jpg',
  }),
  title: { default: CALL_NAME + ' | Request for proposals', template: `%s | ${SITE_CONFIG.name}` },
  // TODO(launch): remove once the RFP is live and its `productionPostId` is set.
  robots: { index: false, follow: false },
};

export default function MorningLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <MorningShell fontClassName={FONTS}>{children}</MorningShell>;
}
