import { CommentFeed } from '@/components/Comment/CommentFeed';
import { ReviewStatusBanner } from '@/components/Bounty/ReviewStatusBanner';
import type { WorkMetadata } from '@/services/metadata.service';

interface RegisteredReportProposalReviewsProps {
  sourceProposalId: number;
  metadata: WorkMetadata | null;
}

export function RegisteredReportProposalReviews({
  sourceProposalId,
  metadata,
}: Readonly<RegisteredReportProposalReviewsProps>) {
  return (
    <div className="mt-6 space-y-6">
      <p className="text-[13.5px] leading-5 text-gray-500">
        Written for the funded proposal this report came from. The report may already address them.
      </p>
      <CommentFeed
        documentId={sourceProposalId}
        unifiedDocumentId={null}
        contentType="preregistration"
        commentType="REVIEW"
        belowEditor={<ReviewStatusBanner bounties={metadata?.bounties ?? []} />}
        readOnly
        onlyAssessedReviews
      />
    </div>
  );
}
