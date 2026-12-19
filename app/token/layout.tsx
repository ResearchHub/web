import { Metadata } from 'next';
import { buildOpenGraphMetadata, SITE_CONFIG } from '@/lib/metadata';
import { TopNavContainer } from '@/app/layouts/components/TopNavContainer';

export const metadata: Metadata = {
  ...buildOpenGraphMetadata({
    title: 'ResearchCoin',
    description:
      'Accelerate science with ResearchCoin: hold it to earn Funding Credits daily, fund research, open RFPs and govern ResearchHub.',
    url: '/token',
  }),
  title: {
    default: 'ResearchCoin',
    template: `%s | ${SITE_CONFIG.name}`,
  },
};

export default function TokenLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    // A landing page with its own hero and footer, so it stays outside
    // PageLayout, under the site's top bar.
    <div className="flex min-h-screen bg-white">
      <TopNavContainer variant="page" />
      <main className="relative min-w-0 flex-1">{children}</main>
    </div>
  );
}
