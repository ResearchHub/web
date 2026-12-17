import { cache } from 'react';
import { Metadata } from 'next';
import { AuthorService } from '@/services/author.service';
import { buildOpenGraphMetadata } from '@/lib/metadata';
import { buildProfileSEOMeta, buildProfileStructuredData } from '@/lib/structured-data';
import { JsonLd } from '@/components/JsonLd';

interface Props {
  params: Promise<{ id: string }>;
}

// Cached so the metadata and the layout share a single fetch.
const getAuthorProfile = cache(async (id: string) => {
  try {
    const user = await AuthorService.getAuthorInfo(Number(id));
    const profile = user.authorProfile;
    return {
      name: profile?.fullName || 'Researcher',
      firstName: profile?.firstName,
      lastName: profile?.lastName,
      headline: profile?.headline,
      description: profile?.description,
      url: `/author/${id}`,
      image: profile?.profileImage,
    };
  } catch {
    return null;
  }
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const profile = await getAuthorProfile(id);
  if (!profile) return {};

  const base = buildOpenGraphMetadata({
    title: profile.headline ? `${profile.name} | ${profile.headline}` : profile.name,
    description:
      profile.description || `View ${profile.name}'s research contributions on ResearchHub.`,
    url: profile.url,
    image: profile.image,
    type: 'profile',
  });

  return {
    ...base,
    other: buildProfileSEOMeta(profile),
  };
}

export default async function AuthorProfileLayout({
  params,
  children,
}: Readonly<Props & { children: React.ReactNode }>) {
  const { id } = await params;
  const profile = await getAuthorProfile(id);

  return (
    <>
      {profile && <JsonLd data={buildProfileStructuredData(profile)} />}
      {children}
    </>
  );
}
