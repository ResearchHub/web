'use client';

import { use, useEffect, useRef, useState, useTransition } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuthorInfo } from '@/hooks/useAuthor';
import { useUser } from '@/contexts/UserContext';
import { Tabs } from '@/components/ui/Tabs';
import { ModerationTab } from '@/components/profile/ModerationTab';
import { ProfileRail, ProfileRailSkeleton } from '@/components/profile/ProfileRail';
import { ProfileWork } from '@/components/profile/ProfileWork';
import { ProfileListSkeleton } from '@/components/profile/ProfileListSkeleton';
import { useAuthorProfileSummary } from '@/components/profile/hooks/useAuthorProfileSummary';
import {
  contentTabsOf,
  parseProfileTab,
  type ProfileSection,
  type ProfileTab,
  sectionCount,
  sectionsOf,
} from '@/components/profile/profileSections';
import { useOrcidCallback } from '@/components/Orcid/lib/hooks/useOrcidCallback';
import { useXConnectCallback } from '@/hooks/useXConnectCallback';
import { PageLayout } from '@/app/layouts/PageLayout';
import { PROFILE_COLUMNS } from '@/app/layouts/pageWidth';
import { cn } from '@/utils/styles';

function toNumberOrNull(value: any): number | null {
  if (value === '' || value === null || value === undefined) return null;
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}

function AuthorProfileError({ error }: { error: string }) {
  return (
    <div className="text-center py-8">
      <div className="text-red-500 text-lg mb-4">Error loading profile</div>
      <div className="text-gray-600">{error}</div>
    </div>
  );
}

const TAB_LABELS: Record<ProfileTab, string> = {
  overview: 'Overview',
  proposals: 'Proposals',
  funding: 'Funding',
  rfps: 'RFPs',
  reviews: 'Reviews',
  comments: 'Comments',
  moderation: 'Moderation',
};

export default function AuthorProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const { user: currentUser, isLoading: isUserLoading, error: userError, refreshUser } = useUser();
  const authorId = toNumberOrNull(resolvedParams.id);
  const [{ author: user, isLoading, error }, refetchAuthorInfo] = useAuthorInfo(authorId);
  const {
    summary,
    isLoading: isSummaryLoading,
    setFundingGivenPublic,
  } = useAuthorProfileSummary(authorId);
  useOrcidCallback({ onSuccess: refreshUser });
  useXConnectCallback();

  const author = user?.authorProfile;
  const isHubEditor = !!currentUser?.authorProfile?.isHubEditor;
  const canModerate = !!(currentUser?.moderator || isHubEditor) && !!author?.userId;

  // The tabs this person has: Overview and one per kind of work, then
  // Moderation for those who may.
  const sections = sectionsOf(summary);
  const tabs: ProfileTab[] = [
    ...contentTabsOf(sections),
    ...(canModerate ? (['moderation'] as const) : []),
  ];

  // The tab is in the address, so a link can open one. One this person
  // doesn't have, or an unknown one (the old `activity`), opens the first.
  const searchParams = useSearchParams();
  const router = useRouter();
  const [, startTransition] = useTransition();
  const urlTab = parseProfileTab(searchParams.get('tab'));
  const [pendingTab, setPendingTab] = useState<ProfileTab | null>(null);

  useEffect(() => {
    if (pendingTab === urlTab) setPendingTab(null);
  }, [urlTab, pendingTab]);

  const asked = pendingTab ?? urlTab;
  const activeTab: ProfileTab = asked && tabs.includes(asked) ? asked : tabs[0];

  const changeTab = (tabId: string) => {
    const nextTab = parseProfileTab(tabId);
    if (!nextTab || !tabs.includes(nextTab)) return;
    setPendingTab(nextTab);
    startTransition(() => {
      const query = new URLSearchParams(searchParams);
      query.set('tab', nextTab);
      router.replace(`/author/${authorId}?${query.toString()}`, { scroll: false });
    });
  };

  // A number in the left column opens its kind's tab (and the Moderation
  // menu opens Moderation), scrolled to where the tabs show if they're out of sight.
  const workRef = useRef<HTMLDivElement>(null);
  const openSection = (section: ProfileSection | 'moderation') => {
    changeTab(tabs.includes(section) ? section : tabs[0]);
    const work = workRef.current;
    if (!work) return;
    const { top } = work.getBoundingClientRect();
    if (top < 80 || top > window.innerHeight * 0.6) {
      work.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const profileLoading = isLoading || isUserLoading;
  const profileError = error || userError;

  if (profileError) {
    return (
      <PageLayout contentWidth="document">
        <AuthorProfileError error={error || userError?.message || 'Unknown error'} />
      </PageLayout>
    );
  }
  if (!profileLoading && !author) {
    return (
      <PageLayout contentWidth="document">
        <AuthorProfileError error="Author not found" />
      </PageLayout>
    );
  }

  const renderWork = () => {
    if (!author || !summary) {
      return isSummaryLoading || !author ? <ProfileListSkeleton rows={4} /> : null;
    }
    if (activeTab === 'moderation') {
      return (
        <ModerationTab
          userId={author.userId!.toString()}
          authorId={author.id}
          refetchAuthorInfo={refetchAuthorInfo}
        />
      );
    }
    return (
      <ProfileWork
        author={author}
        summary={summary}
        sections={sections}
        tab={activeTab}
        onOpen={openSection}
      />
    );
  };

  return (
    <PageLayout contentWidth="document">
      {/* The person on the left, their work on the right; one column below 1024px. */}
      <div className={cn('lg:grid lg:items-start', PROFILE_COLUMNS)}>
        <aside className="min-w-0 lg:sticky lg:top-6 lg:max-h-[calc(100dvh-var(--top-bar-height)-48px)] lg:overflow-y-auto scrollbar-on-hover">
          {author ? (
            <ProfileRail
              author={author}
              summary={summary}
              isSummaryLoading={isSummaryLoading}
              refetchAuthorInfo={refetchAuthorInfo}
              onOpen={openSection}
              onOpenModeration={canModerate ? () => openSection('moderation') : undefined}
              onFundingGivenPublicChange={setFundingGivenPublic}
            />
          ) : (
            <ProfileRailSkeleton />
          )}
        </aside>

        <div ref={workRef} className="mt-6 min-w-0 scroll-mt-4 lg:!mt-0">
          {summary && (
            <Tabs
              variant="page"
              activeTab={activeTab}
              onTabChange={changeTab}
              className="mb-6"
              tabs={tabs.map((tab) => ({
                id: tab,
                label: TAB_LABELS[tab],
                count:
                  tab === 'overview' || tab === 'moderation'
                    ? undefined
                    : sectionCount(summary, tab).toLocaleString(),
              }))}
            />
          )}
          {renderWork()}
        </div>
      </div>
    </PageLayout>
  );
}
