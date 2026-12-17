import { Metadata } from 'next';
import { buildOpenGraphMetadata } from '@/lib/metadata';
import { VisitorHome } from '@/components/Home/visitor/VisitorHome';

export const metadata: Metadata = buildOpenGraphMetadata({
  title: 'Fund science. Effectively.',
  description:
    'Say what you want science to solve. AI agents plan the funding, source the researchers and review their proposals. You approve every dollar.',
  url: '/start',
});

/** The Square: a landing page of its own for funders and scientists, open to everyone. `/` is unchanged. */
export default function StartPage() {
  return <VisitorHome />;
}
