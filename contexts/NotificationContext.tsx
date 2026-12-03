'use client';

import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { NotificationService } from '@/services/notification.service';
import { useSession } from 'next-auth/react';
import type { NotificationListResponse } from '@/services/types/notification.dto';

interface NotificationContextType {
  notificationData: NotificationListResponse;
  loading: boolean;
  error: string | null;
  loadMoreError: string | null;
  unreadCount: number;
  isLoadingMore: boolean;
  refreshUnreadCount: () => Promise<void>;
  /** Resolves to whether the first page loaded. */
  fetchNotifications: () => Promise<boolean>;
  fetchNextPage: () => Promise<void>;
  markAllAsRead: () => Promise<void>;
  setIsLoadingMore: (isLoadingMore: boolean) => void;
}

const NotificationContext = createContext<NotificationContextType>({
  notificationData: { results: [], count: 0, next: null, previous: null },
  loading: true,
  error: null,
  loadMoreError: null,
  unreadCount: 0,
  isLoadingMore: false,
  refreshUnreadCount: async () => {},
  fetchNotifications: () => Promise.resolve(false),
  fetchNextPage: async () => {},
  markAllAsRead: async () => {},
  setIsLoadingMore: () => {},
});

const EMPTY_NOTIFICATIONS: NotificationListResponse = {
  results: [],
  count: 0,
  next: null,
  previous: null,
};

/** What a signed-out visitor sees: nothing to load and nothing unread. */
const SIGNED_OUT_VALUE: NotificationContextType = {
  notificationData: EMPTY_NOTIFICATIONS,
  loading: false,
  error: null,
  loadMoreError: null,
  unreadCount: 0,
  isLoadingMore: false,
  refreshUnreadCount: async () => {},
  fetchNotifications: () => Promise.resolve(false),
  fetchNextPage: async () => {},
  markAllAsRead: async () => {},
  setIsLoadingMore: () => {},
};

export function NotificationProvider({ children }: { children: React.ReactNode }) {
  const { status } = useSession();
  const isSignedIn = status === 'authenticated';
  const [notificationData, setNotificationData] =
    useState<NotificationListResponse>(EMPTY_NOTIFICATIONS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  const fetchNotifications = useCallback(async () => {
    setLoading(true);
    setError(null);
    setLoadMoreError(null);
    try {
      const response = await NotificationService.getNotifications();
      setNotificationData(response);
      return true;
    } catch (err) {
      setError('Failed to load notifications');
      console.error(err);
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchNextPage = useCallback(async () => {
    if (!notificationData.next || loading || isLoadingMore) return;
    try {
      setIsLoadingMore(true);
      setLoadMoreError(null);
      const response = await NotificationService.getNotificationsByUrl(notificationData.next);

      setNotificationData((prev) => ({
        ...response,
        results: [...prev.results, ...response.results],
      }));
    } catch (err) {
      setLoadMoreError('Failed to load more notifications');
      console.error(err);
    } finally {
      setIsLoadingMore(false);
    }
  }, [notificationData.next, loading, isLoadingMore]);

  const refreshUnreadCount = async () => {
    try {
      const response = await NotificationService.getUnreadCount();
      setUnreadCount(response.count);
    } catch (error) {
      console.error('Failed to fetch unread count:', error);
    }
  };

  // Loads the count on sign-in and forgets the last account's notifications on sign-out.
  useEffect(() => {
    if (isSignedIn) {
      refreshUnreadCount();
    } else {
      setNotificationData(EMPTY_NOTIFICATIONS);
      setUnreadCount(0);
    }
  }, [isSignedIn]);

  // Loaded notifications keep their read flags so the open list still marks what was new.
  const markAllAsRead = useCallback(async () => {
    try {
      await NotificationService.markAllAsRead();
      setUnreadCount(0);
    } catch (err) {
      console.error('Failed to mark all notifications as read:', err);
    }
  }, []);

  // The provider stays the same element whether or not anyone is signed in. Swapping it for
  // another component on sign-in would remount the whole page, losing open panels and forms.
  return (
    <NotificationContext.Provider
      value={
        isSignedIn
          ? {
              notificationData,
              loading,
              error,
              loadMoreError,
              unreadCount,
              isLoadingMore,
              refreshUnreadCount,
              fetchNotifications,
              fetchNextPage,
              markAllAsRead,
              setIsLoadingMore,
            }
          : SIGNED_OUT_VALUE
      }
    >
      {children}
    </NotificationContext.Provider>
  );
}

export const useNotifications = () => useContext(NotificationContext);
