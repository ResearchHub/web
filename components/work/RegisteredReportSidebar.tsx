import Link from 'next/link';
import { ArrowRight, Star } from 'lucide-react';
import { JOURNAL_ISSN, JOURNAL_LICENSE_URL } from '@/components/Journal/JournalDetails';
import { Avatar } from '@/components/ui/Avatar';
import { Icon } from '@/components/ui/icons/Icon';
import type {
  RegisteredReportProposalDetails,
  RegisteredReportTrackerStep,
} from '@/types/registeredReport';
import { formatTimeAgo } from '@/utils/date';
import { buildRegisteredReportTrackerHref } from '@/utils/registeredReportRoute';
import { cn } from '@/utils/styles';

interface RegisteredReportSidebarProps {
  reportId: number;
  /** "Stage 1", from the report's title, if it names one. */
  stage?: string;
  proposal: RegisteredReportProposalDetails | null;
  /** The RFP, the funded proposal and this report, as the reader may open them. */
  tracker: RegisteredReportTrackerStep[];
  reportDoi?: string;
  reviewsUrl?: string;
  /** The funded proposal, when the reader can open it. */
  proposalUrl?: string | null;
  className?: string;
}

/** A heading over a list in the sidebar, as the proposal page's Activity. */
const SECTION_HEADING = 'pb-3 text-[15px] font-semibold text-gray-900';

const STEP_LABELS: Record<RegisteredReportTrackerStep['stage'], string> = {
  grant: 'Request for proposals',
  proposal: 'Funded proposal',
  registered_report: 'This report',
};

/**
 * A registered report's details, beside it from 1024px up and under it below
 * that: the journal it is in, in the light card a proposal's funding takes,
 * with its terms and the funded proposal as its one button; the path from the
 * RFP to this report; and the proposal's peer reviews, each with its score.
 */
export function RegisteredReportSidebar({
  reportId,
  stage,
  proposal,
  tracker,
  reportDoi,
  reviewsUrl,
  proposalUrl,
  className,
}: Readonly<RegisteredReportSidebarProps>) {
  const facts = [
    { label: 'Article type', value: stage ? `Registered report, ${stage}` : 'Registered report' },
    { label: 'License', value: 'CC-BY 4.0', href: JOURNAL_LICENSE_URL },
    { label: 'ISSN', value: JOURNAL_ISSN },
    ...(reportDoi
      ? [{ label: 'DOI', value: reportDoi, href: `https://doi.org/${reportDoi}` }]
      : []),
  ];
  const steps = tracker.filter((step) => step.exists || step.stage === 'proposal');
  const reviews = proposal?.peerReviews ?? [];

  return (
    <div className={cn('flex flex-col gap-8 pb-4', className)}>
      <section aria-label="ResearchHub Journal" className="rounded-lg bg-primary-50 p-4">
        <Link href="/journal" className="group flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center bg-primary-500">
            <Icon name="rhJournal2" size={24} color="white" />
          </span>
          <span className="min-w-0">
            <span className="block text-[15px] font-semibold leading-tight text-gray-900 group-hover:text-primary-700">
              ResearchHub Journal
            </span>
            <span className="block text-[13px] text-gray-500">Open access, paid peer review</span>
          </span>
        </Link>
        <dl className="mt-4 divide-y divide-primary-100 border-y border-primary-100 text-[13.5px]">
          {facts.map((fact) => (
            <div key={fact.label} className="flex items-baseline justify-between gap-4 py-2">
              <dt className="shrink-0 text-gray-500">{fact.label}</dt>
              <dd className="min-w-0 truncate text-right font-medium text-gray-900">
                {fact.href ? (
                  <a
                    href={fact.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary-700 hover:underline"
                  >
                    {fact.value}
                  </a>
                ) : (
                  fact.value
                )}
              </dd>
            </div>
          ))}
        </dl>
        {proposalUrl && (
          <Link
            href={proposalUrl}
            className="mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-4 text-[14px] font-semibold text-gray-900 transition-colors hover:bg-gray-50"
          >
            Read the funded proposal
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        )}
      </section>

      {steps.length > 1 && (
        <section aria-label="From RFP to report">
          <h2 className={SECTION_HEADING}>From RFP to report</h2>
          <ol>
            {steps.map((step, index) => {
              const href =
                step.stage === 'registered_report'
                  ? null
                  : buildRegisteredReportTrackerHref(step, reportId);
              const isLast = index === steps.length - 1;
              return (
                <li key={step.stage} className="relative flex gap-3 pb-4 last:pb-0">
                  {/* The line down to the next step, through the dots' centres. */}
                  {!isLast && (
                    <span
                      aria-hidden
                      className="absolute bottom-0 left-[5px] top-4 w-px bg-gray-200"
                    />
                  )}
                  <span
                    aria-hidden
                    className={cn(
                      'mt-[5px] h-[11px] w-[11px] shrink-0 rounded-full border-2',
                      isLast ? 'border-primary-500 bg-primary-500' : 'border-gray-300 bg-white'
                    )}
                  />
                  <div className="min-w-0">
                    <p className="text-[12.5px] font-medium text-gray-500">
                      {STEP_LABELS[step.stage]}
                    </p>
                    {href && step.title && (
                      <Link
                        href={href}
                        className="line-clamp-2 text-[14px] font-medium leading-snug text-gray-900 hover:text-primary-700"
                      >
                        {step.title}
                      </Link>
                    )}
                    {step.stage === 'proposal' && !step.exists && (
                      <p className="text-[14px] leading-snug text-gray-500">
                        Restricted or unavailable to you
                      </p>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        </section>
      )}

      {reviewsUrl && reviews.length > 0 && (
        <section aria-label="Peer reviews">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className={SECTION_HEADING}>Peer reviews</h2>
            <Link
              href={reviewsUrl}
              scroll={false}
              className="text-[13px] font-semibold text-primary-600 hover:text-primary-700"
            >
              Read them
            </Link>
          </div>
          <ul className="space-y-3">
            {reviews.map((review) => {
              const { authorProfile } = review.createdBy;
              return (
                <li key={review.id} className="flex items-center gap-3">
                  <div className="shrink-0">
                    <Avatar
                      src={authorProfile.profileImage}
                      alt={authorProfile.fullName}
                      size="sm"
                      authorId={authorProfile.id || undefined}
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <Link
                      href={reviewsUrl}
                      scroll={false}
                      className="block truncate text-[14px] font-medium text-gray-900 hover:text-primary-700"
                    >
                      {authorProfile.fullName}
                    </Link>
                    <p suppressHydrationWarning className="text-[12.5px] text-gray-500">
                      {formatTimeAgo(review.createdDate)}
                    </p>
                  </div>
                  <span
                    className="flex shrink-0 items-center gap-0.5"
                    aria-label={`${review.score} out of 5`}
                  >
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        aria-hidden
                        className={cn(
                          'h-3.5 w-3.5',
                          i < review.score
                            ? 'fill-amber-500 text-amber-500'
                            : 'fill-none text-gray-300'
                        )}
                      />
                    ))}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
