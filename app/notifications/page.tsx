'use client';

import { useEffect } from 'react';
import { useInView } from 'react-intersection-observer';
import { PageLayout } from '@/app/layouts/PageLayout';
import { PageHeader } from '@/components/ui/PageHeader';
import { useNotifications } from '@/contexts/NotificationContext';
import { NotificationList } from '@/components/Notification/NotificationList';

export default function NotificationsPage() {
  const {
    notificationData,
    loading,
    isLoadingMore,
    error,
    loadMoreError,
    fetchNotifications,
    fetchNextPage,
    markAllAsRead,
  } = useNotifications();

  useEffect(() => {
    fetchNotifications().then((loaded) => {
      if (loaded) markAllAsRead();
    });
  }, [fetchNotifications, markAllAsRead]);

  const { ref: sentinelRef } = useInView({
    threshold: 0,
    rootMargin: '200px',
    onChange: (inView) => {
      if (inView && notificationData.next && !loading && !isLoadingMore) {
        fetchNextPage();
      }
    },
  });

  return (
    <PageLayout contentWidth="narrow">
      <PageHeader title="Notifications" className="mb-6" />
      <NotificationList
        notifications={notificationData.results}
        loading={loading}
        error={error}
        isLoadingMore={isLoadingMore}
        hasMore={!!notificationData.next}
        loadMoreError={loadMoreError}
        onRetryLoadMore={fetchNextPage}
      />

      {!loading && !isLoadingMore && !loadMoreError && notificationData.next && (
        <div ref={sentinelRef} className="h-10" aria-hidden="true" />
      )}
    </PageLayout>
  );
}
