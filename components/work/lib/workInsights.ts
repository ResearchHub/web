import type { Work } from '@/types/work';

/** Whether a work has any of the details its Insights sheet (`WorkInsights`) shows. */
export function hasWorkInsights(work: Work): boolean {
  return (
    (work.versions ?? []).some((version) => version.isResearchHubJournal) ||
    !!work.journal ||
    (work.peerReviews?.length ?? 0) > 0 ||
    !!work.doi ||
    (work.postType !== 'QUESTION' && !!work.license) ||
    (work.formats?.length ?? 0) > 0
  );
}
