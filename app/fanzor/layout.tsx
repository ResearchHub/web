import type { Metadata } from 'next';
import { Fragment_Mono, Source_Serif_4 } from 'next/font/google';
import { buildOpenGraphMetadata, SITE_CONFIG } from '@/lib/metadata';
import { FanzorShell } from './components/FanzorShell';
import { CALL_NAME, HERO } from './data/content';
import './fanzor.css';

const display = Source_Serif_4({
  subsets: ['latin'],
  style: ['normal', 'italic'],
  axes: ['opsz'],
  variable: '--font-fanzor-display',
  display: 'swap',
});
const label = Fragment_Mono({
  subsets: ['latin'],
  weight: '400',
  variable: '--font-fanzor-label',
  display: 'swap',
});

export const metadata: Metadata = {
  ...buildOpenGraphMetadata({
    title: `${HERO.text} ${HERO.emphasis}`,
    description: HERO.lead,
    url: '/fanzor',
    image: '/fanzor/og.jpg',
  }),
  title: {
    default: `${CALL_NAME} — Request for proposals`,
    template: `%s | ${SITE_CONFIG.name}`,
  },
  robots: { index: false, follow: false },
};

export default function FanzorLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <FanzorShell fontClassName={`${display.variable} ${label.variable}`}>{children}</FanzorShell>
  );
}
