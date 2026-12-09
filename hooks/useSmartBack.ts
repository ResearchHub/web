'use client';

import { useState, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';

const SPECIAL_ROUTES = ['/proposal/', '/rfp/', '/post/', '/paper/', '/author/', '/question/'];

/**
 * Back to the previous page; with none to go back to (the page was opened
 * directly), to `fallbackHref`, the home page unless the caller says otherwise.
 */
export const useSmartBack = (fallbackHref = '/') => {
  const router = useRouter();
  const pathname = usePathname();
  const [previousRoute, setPreviousRoute] = useState<string | null>(null);

  useEffect(() => {
    const handleRouteChange = (url: string) => {
      const currentPathBase = pathname.split('/').slice(0, 3).join('/');
      const newPathBase = url.split('/').slice(0, 3).join('/');

      if (currentPathBase !== newPathBase) {
        setPreviousRoute(pathname);
      }
    };

    const originalPush = router.push;
    router.push = (...args) => {
      handleRouteChange(args[0].toString());
      return originalPush.apply(router, args);
    };

    return () => {
      router.push = originalPush;
    };
  }, [pathname, router]);

  const goBack = () => {
    if (window.history.length <= 1) {
      router.push(fallbackHref);
      return;
    }

    const isSpecialRoute = SPECIAL_ROUTES.some((route) => pathname.startsWith(route));

    if (isSpecialRoute && previousRoute && previousRoute !== pathname) {
      router.push(previousRoute);
    } else {
      router.back();
    }
  };

  return goBack;
};
