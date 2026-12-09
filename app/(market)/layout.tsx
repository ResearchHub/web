import type { ReactNode } from 'react';
import { PageLayout } from '@/app/layouts/PageLayout';

/**
 * The homepage's two lists, each on a page of its own: /fund (RFPs) and
 * /proposals, where its See all links lead. One column as wide as the
 * homepage's main one, so the cards are the same size.
 */
export default function MarketLayout({ children }: { children: ReactNode }) {
  return <PageLayout contentWidth="narrow">{children}</PageLayout>;
}
