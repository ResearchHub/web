import { Metadata } from 'next';
import { buildOpenGraphMetadata, SITE_CONFIG } from '@/lib/metadata';
import { TopNavContainer } from '@/app/layouts/components/TopNavContainer';

export const metadata: Metadata = {
  ...buildOpenGraphMetadata({
    title: 'SciCon 2026: talks on fixing how science is funded',
    description:
      'Watch Brian Armstrong, Jason Kelly, Renee Wegrzyn and more at SciCon 2026, ResearchHub’s conference on advancing the scientific enterprise.',
    url: '/scicon',
    // The event's title card.
    image: '/scicon/og.jpg',
  }),
  title: {
    default: 'SciCon 2026',
    template: `%s | ${SITE_CONFIG.name}`,
  },
};

export default function SciconLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    // A landing page with a hero of its own and the site's footer, so it
    // stays outside PageLayout, under the site's top bar.
    <div className="flex min-h-screen bg-white">
      <TopNavContainer variant="page" />
      <main className="relative min-w-0 flex-1">{children}</main>
    </div>
  );
}
