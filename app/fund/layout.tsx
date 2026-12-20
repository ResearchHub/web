import type { ReactNode } from 'react';
import { PageLayout } from '@/app/layouts/PageLayout';

/**
 * /fund in the homepage's full box, not the narrow column /proposals keeps:
 * the featured RFP sits beside the page's headline, and the cards below run
 * three to a row on a wide screen.
 */
export default function FundLayout({ children }: { children: ReactNode }) {
  return <PageLayout>{children}</PageLayout>;
}
