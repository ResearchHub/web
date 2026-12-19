'use client';

import { useRouter } from 'next/navigation';
import type { SearchSuggestion } from '@/types/search';
import { navigateToAuthorProfile } from '@/utils/navigation';

/**
 * Opens what a search suggestion points at, after `onOpen` (which closes the
 * search that showed it). Shared by the desktop search modal and the phone
 * search panel.
 */
export function useOpenSearchSuggestion(onOpen: () => void) {
  const router = useRouter();

  return (suggestion: SearchSuggestion) => {
    try {
      onOpen();

      if (suggestion.entityType === 'paper') {
        if (suggestion.contentType === 'preregistration' && suggestion.id) {
          router.push(`/proposal/${suggestion.id}/${suggestion.slug || ''}`);
        } else if (suggestion.contentType && suggestion.contentType !== 'paper' && suggestion.id) {
          router.push(`/post/${suggestion.id}`);
        } else {
          // Paper pages are retired.
          router.push('/');
        }
      } else if (suggestion.entityType === 'user' || suggestion.entityType === 'author') {
        navigateToAuthorProfile(suggestion.authorProfile.id);
      } else if (suggestion.entityType === 'post') {
        router.push(`/post/${suggestion.id}`);
      }
    } catch (error) {
      console.error('Error handling search suggestion selection:', error);
      router.push('/');
    }
  };
}
