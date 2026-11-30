import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { RecruitingApp } from '@/components/Recruiting/RecruitingApp';
import { PRODUCT_NAME } from '@/components/Recruiting/productName';

export const metadata: Metadata = {
  title: { absolute: PRODUCT_NAME },
  robots: { index: false, follow: false, nocache: true },
};

/**
 * Scientist Finder, the tool, bare: no ResearchHub sidebar or top bar. The tool is
 * mounted here rather than in the pages so it stays mounted as the URL moves
 * from a new search to the one its first message created, and between
 * searches; the pages only give each URL a route.
 */
export default function RecruitingSearchLayout({ children }: { readonly children: ReactNode }) {
  return (
    <>
      <RecruitingApp />
      {children}
    </>
  );
}
