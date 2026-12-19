'use client';

import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useCachedState } from '@/hooks/useCachedState';
import { AuthorService } from '@/services/author.service';
import type { AuthorProfileSummary } from '@/types/authorProfileSummary';

/**
 * An author's profile numbers and roles: one request per profile. Back to the
 * profile shows the numbers it had, without a request.
 *
 * `setFundingGivenPublic` is for the author on their own profile: it shows the
 * change at once, saves it, and puts it back if saving fails.
 */
export function useAuthorProfileSummary(authorId: number | null) {
  const [summary, setSummary] = useCachedState<AuthorProfileSummary | null>(
    `profile-summary:${authorId ?? ''}`,
    null
  );
  const [failed, setFailed] = useState(false);
  const hasSummary = summary != null;

  useEffect(() => {
    if (authorId == null || hasSummary) return;
    let cancelled = false;
    AuthorService.getProfileSummary(authorId).then(
      (result) => {
        if (!cancelled) setSummary(result);
      },
      () => {
        // The profile still shows who they are; only the numbers are missing.
        if (!cancelled) setFailed(true);
      }
    );
    return () => {
      cancelled = true;
    };
  }, [authorId, hasSummary, setSummary]);

  const setFundingGivenPublic = useCallback(
    async (isPublic: boolean) => {
      if (authorId == null || !summary) return;
      setSummary({ ...summary, isFundingGivenPublic: isPublic });
      try {
        await AuthorService.setFundingGivenPublic(authorId, isPublic);
      } catch {
        setSummary(summary);
        toast.error("Couldn't save that change. Please try again.");
      }
    },
    [authorId, summary, setSummary]
  );

  return {
    summary,
    isLoading: !hasSummary && !failed && authorId != null,
    setFundingGivenPublic,
  };
}
