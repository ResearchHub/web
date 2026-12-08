import { SITE_CONFIG } from '@/lib/metadata';

export const generateMetadata = () => ({
  title: 'About | ResearchHub',
  description: 'Learn more about ResearchHub, our mission, and the team behind the platform.',
  openGraph: {
    title: 'About | ResearchHub',
    description: 'Learn more about ResearchHub, our mission, and the team behind the platform.',
    url: `${SITE_CONFIG.url}/team`,
    type: 'website',
    images: [SITE_CONFIG.ogImage],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'About | ResearchHub',
    description: 'Learn more about ResearchHub, our mission, and the team behind the platform.',
    images: [SITE_CONFIG.ogImage],
  },
});

/** `/team` sends visitors on to the team on the About page (see page.tsx). */
export default function TeamLayout({ children }: { children: React.ReactNode }) {
  return children;
}
