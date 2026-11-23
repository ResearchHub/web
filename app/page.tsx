import { Metadata } from 'next';
import { buildOpenGraphMetadata } from '@/lib/metadata';
import { HomePage } from '@/components/Home/HomePage';
import {
  HOME_PREVIEWS_ENABLED,
  HOME_PREVIEW_PARAM,
} from '@/components/Home/preview/homePreviewFlag';

export const metadata: Metadata = buildOpenGraphMetadata({
  title: 'Fund the science you want answered',
  description:
    'Describe what you want science to find out. ResearchHub drafts a funding opportunity that scientists can apply to, and you fund the best plan.',
  url: '/',
});

export default async function Home({ searchParams }: PageProps<'/'>) {
  // Read only where previews are on, so the production homepage stays static.
  const previewKey = HOME_PREVIEWS_ENABLED ? (await searchParams)[HOME_PREVIEW_PARAM] : undefined;
  return <HomePage previewKey={typeof previewKey === 'string' ? previewKey : undefined} />;
}
