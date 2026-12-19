'use client';

import { useEffect, useState } from 'react';
import { useCachedState } from '@/hooks/useCachedState';
import { AuthorService } from '@/services/author.service';
import type { AuthorProfileSummary } from '@/types/authorProfileSummary';

/**
 * An author's profile numbers and roles: one request per profile. Back to the
 * profile shows the numbers it had, without a request.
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

  return { summary, isLoading: !hasSummary && !failed && authorId != null };
}
