import { Metadata } from 'next';
import { buildOpenGraphMetadata } from '@/lib/metadata';
import { HomePage } from '@/components/Home/HomePage';

export const metadata: Metadata = buildOpenGraphMetadata({
  title: 'Fund the science you want answered',
  description:
    'Describe what you want science to find out. ResearchHub drafts a funding opportunity that scientists can apply to, and you fund the best plan.',
  url: '/',
});

export default function Home() {
  return <HomePage />;
}
