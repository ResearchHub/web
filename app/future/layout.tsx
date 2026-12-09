import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = {
  title: 'Possible Worlds',
  description:
    'What future would you build? Add one idea to ResearchHub’s collective picture of tomorrow.',
};

export const viewport: Viewport = {
  themeColor: '#070c1e',
  viewportFit: 'cover',
};

export default function FutureLayout({ children }: { children: ReactNode }) {
  return children;
}
