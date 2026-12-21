import { CommentFeed } from '@/components/Comment/CommentFeed';

interface RegisteredReportProposalUpdatesProps {
  sourceProposalId: number;
}

export function RegisteredReportProposalUpdates({
  sourceProposalId,
}: Readonly<RegisteredReportProposalUpdatesProps>) {
  return (
    <div className="mt-6 space-y-6">
      <p className="text-[13.5px] leading-5 text-gray-500">
        Posted on the funded proposal this report came from.
      </p>
      <CommentFeed
        documentId={sourceProposalId}
        unifiedDocumentId={null}
        contentType="preregistration"
        commentType="AUTHOR_UPDATE"
        readOnly
      />
    </div>
  );
}
