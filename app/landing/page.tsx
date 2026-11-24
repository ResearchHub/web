import { Metadata } from 'next';
import { buildOpenGraphMetadata } from '@/lib/metadata';
import { HomePage } from '@/components/Home/HomePage';
import {
  HOME_PREVIEWS_ENABLED,
  HOME_PREVIEW_PARAM,
} from '@/components/Home/preview/homePreviewFlag';

const single = (value: string | string[] | undefined) =>
  typeof value === 'string' ? value : undefined;

export const metadata: Metadata = buildOpenGraphMetadata({
  title: 'Fund the science you want answered',
  description:
    'Describe what you want science to find out. ResearchHub drafts a funding opportunity that scientists can apply to, and you fund the best plan.',
  url: '/',
});

/** What `/` serves a signed-out visitor; proxy.ts sends them here and signed-in users to the feed. */
export default async function LandingPage({ searchParams }: PageProps<'/landing'>) {
  // Read only where previews are on, so the production page stays static.
  const params = HOME_PREVIEWS_ENABLED ? await searchParams : {};
  return <HomePage previewKey={single(params[HOME_PREVIEW_PARAM])} />;
}
