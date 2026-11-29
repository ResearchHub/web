import type { Metadata } from 'next';
import { RecruitingStart } from '@/components/Recruiting/RecruitingStart';

export const metadata: Metadata = {
  title: { absolute: 'ResearchHub Recruiting' },
  robots: { index: false, follow: false, nocache: true },
};

/** Signed in only (see `proxy.ts`): sends the user on to the tool or to onboarding. */
export default function RecruitingStartPage() {
  return <RecruitingStart />;
}
