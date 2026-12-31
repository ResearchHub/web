import type { ReactNode } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Bricolage_Grotesque } from 'next/font/google';
import { PoolCheckoutProvider } from '@/components/TopicPools/PoolCheckout';
import { TOPIC_POOLS_ON } from '@/utils/topicPools';

const display = Bricolage_Grotesque({
  subsets: ['latin'],
  variable: '--font-pools-display',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Funding pools',
  description: 'Submit a question. If 10 people back it, a pool helps pay for the study.',
  robots: { index: false },
};

/** Funding pools: a 404 unless NEXT_PUBLIC_TOPIC_POOLS=on. */
export default function PoolsLayout({ children }: { readonly children: ReactNode }) {
  if (!TOPIC_POOLS_ON) notFound();
  return (
    <div className={display.variable}>
      <PoolCheckoutProvider>{children}</PoolCheckoutProvider>
    </div>
  );
}
