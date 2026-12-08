import { Metadata } from 'next';
import { buildOpenGraphMetadata, SITE_CONFIG } from '@/lib/metadata';
import { TopNavContainer } from '@/app/layouts/components/TopNavContainer';

export const metadata: Metadata = {
  ...buildOpenGraphMetadata({
    title: 'Endowment',
    description:
      'Earn Funding Credits on your ResearchCoin deposits. Daily yield to direct toward open-science research proposals.',
    url: '/endowment',
  }),
  title: {
    default: 'Endowment',
    template: `%s | ${SITE_CONFIG.name}`,
  },
};

export default function EndowmentLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    // A landing page with a hero, a footer and a strip of its own under the
    // site's top bar, so it stays outside PageLayout; the bar lies over the
    // hero's top padding.
    <div className="flex min-h-screen bg-white">
      <TopNavContainer variant="page" />
      <main className="relative min-w-0 flex-1">{children}</main>
    </div>
  );
}
