'use client';

import { HomeClosingBand } from '@/components/Home/HomeClosingBand';
import { HomeFooter } from '@/components/Home/HomeFooter';
import { useUser } from '@/contexts/UserContext';

/** The homepage's end: the dark band with Sign up for someone signed out, then the footer links. */
export function GiveFooter() {
  const { user, isLoading } = useUser();
  return (
    <>
      {!isLoading && !user && <HomeClosingBand logSignUp={false} />}
      <HomeFooter />
    </>
  );
}
