import { notFound, redirect } from 'next/navigation';
import { isDeniedByApi } from '@/services/types';
import { Work } from '@/types/work';
import { appendQueryString, generateSlug, buildWorkUrl } from '@/utils/url';
import { buildRegisteredReportUrl } from '@/utils/registeredReportRoute';

/**
 * Opens an author profile using the appropriate routing mechanism
 * @param authorId The ID of the author to navigate to
 * @param newTab Whether to open in a new tab (defaults to true)
 */
export const navigateToAuthorProfile = (authorId: number | string | undefined, newTab = false) => {
  if (!authorId) return;

  const url = `/author/${authorId}`;

  if (newTab) {
    window.open(url, '_blank');
  } else {
    // For development, use router
    // Note: This doesn't work directly as a util function
    // The component should handle this case with useRouter
    window.location.href = url;
  }
};

/**
 * For a page whose document didn't load. Missing, removed and private ones are
 * "not found". When the API was busy or failed the page does exist, so the
 * error page shows instead (`app/error.tsx`): it can try again, and search
 * engines keep the address.
 * @param error What loading the document threw
 */
export function notFoundOrThrow(error: unknown): never {
  if (isDeniedByApi(error)) notFound();
  throw error;
}

/**
 * Handles redirection for fundraise posts
 * @param work The work object to check for fundraise
 * @param id The post ID
 * @param slug The post slug
 */
export function handleFundraiseRedirect(work: Work, id: string, slug: string) {
  if (work.fundraise) {
    redirect(`/proposal/${id}/${slug}`);
  }
}

/**
 * Handles redirection for question posts
 * @param work The work object to check for question type
 * @param id The post ID
 * @param slug The post slug
 * @param tab Optional tab to append to the URL (e.g., 'conversation', 'bounties')
 */
export function handleQuestionRedirect(work: Work, id: string, slug: string, tab?: string) {
  if (work.postType === 'QUESTION') {
    const basePath = `/question/${id}/${slug}`;
    const redirectPath = tab ? `${basePath}/${tab}` : basePath;
    redirect(redirectPath);
  }
}

/**
 * Handles redirection for registered reports
 * @param work The work object to check for registered report type
 * @param id The post ID
 * @param slug The post slug
 */
export function handleRegisteredReportRedirect(work: Work, id: string, slug: string) {
  if (work.postType === 'REGISTERED_REPORT') {
    redirect(buildRegisteredReportUrl(id, slug));
  }
}

/**
 * Handles redirection for grant posts
 * @param work The work object to check for grant type
 * @param id The post ID
 * @param slug The post slug
 */
export function handleGrantRedirect(work: Work, id: string, slug: string) {
  if (work.contentType === 'funding_request' || work.postType === 'GRANT') {
    redirect(buildWorkUrl({ id, slug, contentType: 'funding_request' }));
  }
}

/**
 * Handles all post-related redirects
 * @param work The work object to check for redirects
 * @param id The post ID
 * @param slug The post slug
 * @param tab Optional tab to append to the URL for question redirects
 */
export function handlePostRedirect(work: Work, id: string, slug: string, tab?: string) {
  // Check for question redirect first
  handleQuestionRedirect(work, id, slug, tab);

  handleRegisteredReportRedirect(work, id, slug);

  // Then check for fundraise redirect
  handleFundraiseRedirect(work, id, slug);

  // Finally check for grant redirect
  handleGrantRedirect(work, id, slug);
}

/**
 * Handles redirection when slug is missing from the URL
 * @param work The work object to get the slug from
 * @param id The post ID
 * @param currentPath The current path (e.g., 'post', 'question', 'fund', 'paper', 'rfp')
 */
export function handleMissingSlugRedirect(
  work: Work,
  id: string,
  currentPath: string = 'post',
  searchParams?: URLSearchParams
) {
  // Use existing slug if available, otherwise try to generate from title
  let slug = work.slug;

  if (!slug) {
    if (work.title) {
      slug = generateSlug(work.title);
    } else {
      // If no title exists, use 'undefined' to avoid infinite redirection
      slug = 'undefined';
    }
  }

  // Construct the redirect URL
  const redirectPath = appendQueryString(`/${currentPath}/${id}/${slug}`, searchParams);
  redirect(redirectPath);
}
