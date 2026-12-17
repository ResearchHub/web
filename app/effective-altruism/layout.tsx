import { Metadata } from 'next';
import { buildOpenGraphMetadata, SITE_CONFIG } from '@/lib/metadata';
import { TopNavContainer } from '@/app/layouts/components/TopNavContainer';
import { PAGE_DESCRIPTION, PAGE_TITLE } from './content';

export const metadata: Metadata = {
  ...buildOpenGraphMetadata({
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    url: '/effective-altruism',
  }),
  title: {
    default: PAGE_TITLE,
    template: `%s | ${SITE_CONFIG.name}`,
  },
  keywords: [
    'effective altruism',
    'effective giving',
    'high-impact giving',
    'neglected research',
    'metascience',
    'replication',
    'science philanthropy',
    'donor-advised fund',
    'research funding',
    'ResearchHub',
  ],
};

export default function EffectiveAltruismLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="flex min-h-screen bg-white">
      <TopNavContainer variant="page" />
      <main className="relative min-w-0 flex-1">{children}</main>
    </div>
  );
}
