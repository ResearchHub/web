import { AvatarStack } from '@/components/ui/AvatarStack';
import type { PeerReview } from '@/types/work';

export type TabFace = { src: string; alt: string };

/**
 * The reviewers' faces, newest first, once each, for a Reviews tab. The AI
 * review has a face of its own; only people show here.
 */
export function reviewerFaces(peerReviews: PeerReview[] | undefined): TabFace[] {
  const seen = new Set<number>();
  const faces: TabFace[] = [];
  const aiUserId = process.env.NEXT_PUBLIC_AI_REVIEW_USER_ID;
  for (const review of [...(peerReviews ?? [])].reverse()) {
    const profile = review.createdBy.authorProfile;
    if (!profile || seen.has(profile.id)) continue;
    if (aiUserId && String(review.createdBy.id) === aiUserId) continue;
    seen.add(profile.id);
    faces.push({ src: profile.profileImage ?? '', alt: profile.fullName });
  }
  return faces;
}

/** Faces beside a page tab's count, as the consciousness page's tabs show theirs. */
export function TabFaces({ faces }: { readonly faces: TabFace[] }) {
  if (faces.length === 0) return null;
  return (
    <>
      {/* Padded so the row, which scrolls sideways, doesn't clip the rings. */}
      <span aria-hidden className="flex py-0.5 pr-0.5 tablet:hidden">
        <AvatarStack
          items={faces}
          size={20}
          maxItems={2}
          spacing={-8}
          showLabel={false}
          disableTooltip
          ringColorClass="ring-white"
        />
      </span>
      <span aria-hidden className="hidden py-0.5 pr-0.5 tablet:flex">
        <AvatarStack
          items={faces}
          size={24}
          maxItems={3}
          spacing={-8}
          showLabel={false}
          disableTooltip
          ringColorClass="ring-white"
        />
      </span>
    </>
  );
}
