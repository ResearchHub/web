'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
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

  // Each sign-in starts from empty state, as a fresh mount would.
  const [stateIsSignedIn, setStateIsSignedIn] = useState(isSignedIn);
  if (stateIsSignedIn !== isSignedIn) {
    setStateIsSignedIn(isSignedIn);
    setNotificationData(EMPTY_NOTIFICATIONS);
    setLoading(true);
    setError(null);
    setLoadMoreError(null);
    setUnreadCount(0);
    setIsLoadingMore(false);
  }

  // Set before any passive effect runs, so a response that comes back after
  // sign-out (or from an earlier session) is dropped.
  const sessionTokenRef = useRef<object | null>(null);
  useLayoutEffect(() => {
    if (!isSignedIn) return;
    const token = {};
    sessionTokenRef.current = token;
    return () => {
      sessionTokenRef.current = null;
    };
  }, [isSignedIn]);

  const fetchNotifications = useCallback(async () => {
    const token = sessionTokenRef.current;
    if (!token) return false;
    setLoading(true);
    setError(null);
    setLoadMoreError(null);
    try {
      const response = await NotificationService.getNotifications();
      if (sessionTokenRef.current !== token) return false;
      setNotificationData(response);
      return true;
    } catch (err) {
      if (sessionTokenRef.current !== token) return false;
      setError('Failed to load notifications');
      console.error(err);
      return false;
    } finally {
      if (sessionTokenRef.current === token) setLoading(false);
    }
  }, []);

  const fetchNextPage = useCallback(async () => {
    const token = sessionTokenRef.current;
    if (!token || !notificationData.next || loading || isLoadingMore) return;
    try {
      setIsLoadingMore(true);
      setLoadMoreError(null);
      const response = await NotificationService.getNotificationsByUrl(notificationData.next);
      if (sessionTokenRef.current !== token) return;

      setNotificationData((prev) => ({
        ...response,
        results: [...prev.results, ...response.results],
      }));
    } catch (err) {
      if (sessionTokenRef.current !== token) return;
      setLoadMoreError('Failed to load more notifications');
      console.error(err);
    } finally {
      if (sessionTokenRef.current === token) setIsLoadingMore(false);
    }
  }, [notificationData.next, loading, isLoadingMore]);

  const refreshUnreadCount = useCallback(async () => {
    const token = sessionTokenRef.current;
    if (!token) return;
    try {
      const response = await NotificationService.getUnreadCount();
      if (sessionTokenRef.current === token) setUnreadCount(response.count);
    } catch (error) {
      console.error('Failed to fetch unread count:', error);
    }
  }, []);

  useEffect(() => {
    if (isSignedIn) refreshUnreadCount();
  }, [isSignedIn, refreshUnreadCount]);

  // Loaded notifications keep their read flags so the open list still marks what was new.
  const markAllAsRead = useCallback(async () => {
    const token = sessionTokenRef.current;
    if (!token) return;
    try {
      await NotificationService.markAllAsRead();
      if (sessionTokenRef.current === token) setUnreadCount(0);
    } catch (err) {
      console.error('Failed to mark all notifications as read:', err);
    }
  }, []);

  const value = useMemo<NotificationContextType>(
    () =>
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
        : SIGNED_OUT_VALUE,
    [
      isSignedIn,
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
    ]
  );

  // The provider stays the same element whether or not anyone is signed in. Swapping it for
  // another component on sign-in would remount the whole page, losing open panels and forms.
  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>;
}

export const useNotifications = () => useContext(NotificationContext);
