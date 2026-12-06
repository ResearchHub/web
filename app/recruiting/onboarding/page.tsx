import { redirect } from 'next/navigation';
import {
  RECRUITING_START_PATH,
  safeRecruitingNext,
} from '@/components/Recruiting/recruitingRoutes';

/**
 * The onboarding screen is gone. Links to it and sign-in returns saved before
 * it went go on to where they were headed, or to the start page.
 */
export default async function RecruitingOnboardingPage({
  searchParams,
}: {
  readonly searchParams: Promise<{ next?: string | string[] }>;
}) {
  const { next } = await searchParams;
  redirect(safeRecruitingNext(typeof next === 'string' ? next : null) ?? RECRUITING_START_PATH);
}
