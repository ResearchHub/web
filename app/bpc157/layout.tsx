import { Metadata } from 'next';
import { Azeret_Mono, Bodoni_Moda } from 'next/font/google';
import { buildOpenGraphMetadata, SITE_CONFIG } from '@/lib/metadata';
import { SiteFooter } from '@/app/layouts/components/SiteFooter';
import { Bpc157Shell } from './components/Bpc157Shell';
import './bpc157.css';

// A Didone for headlines and numerals, as on an apothecary's label, and a
// plain instrument mono for the small marks.
const display = Bodoni_Moda({
  subsets: ['latin'],
  style: ['normal', 'italic'],
  variable: '--font-bpc157-display',
  display: 'swap',
});
const label = Azeret_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-bpc157-label',
  display: 'swap',
});
const FONTS = `${display.variable} ${label.variable}`;

export const metadata: Metadata = {
  ...buildOpenGraphMetadata({
    title: 'BPC-157: what are the benefits and risks?',
    description:
      'Promising lab studies suggest BPC-157 may help injured tissue heal. This call funds independent experiments on its benefits and risks: submit a proposal.',
    url: '/bpc157',
    image: '/bpc157/og.jpg',
  }),
  title: {
    default: 'BPC-157: request for proposals',
    template: `%s | ${SITE_CONFIG.name}`,
  },
};

export default function Bpc157Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <>
      <Bpc157Shell fontClassName={FONTS}>{children}</Bpc157Shell>
      {/* The site's footer, as on every page; the call's own credit line is above it. */}
      <SiteFooter />
    </>
  );
}
