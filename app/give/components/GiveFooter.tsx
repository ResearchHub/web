'use client';

import { HomeClosingBand } from '@/components/Home/HomeClosingBand';
import { useUser } from '@/contexts/UserContext';

/**
 * The homepage's dark band with Sign up, for someone signed out. The site's
 * footer (SiteFooter) follows it, as on every page (PageLayout).
 */
export function GiveFooter() {
  const { user, isLoading } = useUser();
  return !isLoading && !user && <HomeClosingBand logSignUp={false} />;
}
