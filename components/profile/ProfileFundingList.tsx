'use client';

import Link from 'next/link';
import { DocumentThumbnail } from '@/components/Funding/dashboard/DocumentThumbnail';
import { useMoneyFormat } from '@/components/Funding/dashboard/lib/useMoneyFormat';
import type { FundingGivenRow } from '@/types/authorProfileSummary';
import { formatDate } from '@/utils/date';
import { buildWorkUrl } from '@/utils/url';
import { plural } from './profileSections';
import { ProfileListSkeleton } from './ProfileListSkeleton';

/**
 * The proposals and RFPs someone gave to, largest gift first: what it is, its
 * title, how often they gave and when last, and how much in all.
 */
export function ProfileFundingList({
  rows,
  isLoading,
  skeletonRows = 4,
}: {
  readonly rows: readonly FundingGivenRow[];
  readonly isLoading: boolean;
  readonly skeletonRows?: number;
}) {
  const formatMoney = useMoneyFormat();
  if (isLoading) return <ProfileListSkeleton rows={skeletonRows} />;

  return (
    <ul>
      {rows.map((row) => (
        <li key={row.unifiedDocumentId} className="border-b border-gray-100 last:border-b-0">
          <Link
            href={buildWorkUrl({
              id: row.postId,
              slug: row.slug,
              contentType: row.kind === 'rfp' ? 'funding_request' : 'preregistration',
            })}
            className="group flex items-center gap-3 py-3"
          >
            <DocumentThumbnail image={row.imageUrl} size="lg" />
            <span className="min-w-0 flex-1">
              <span className="block text-[10.5px] font-bold uppercase leading-[14px] tracking-[0.07em] text-gray-500">
                {row.kind === 'rfp' ? 'RFP' : 'Proposal'}
              </span>
              <span className="mt-0.5 line-clamp-2 text-sm font-semibold leading-[18px] text-gray-900 group-hover:underline">
                {row.title}
              </span>
              <span className="mt-0.5 block text-xs text-gray-500">
                {plural(row.contributionsCount, 'contribution')}
                {row.latestDate && ` · latest ${formatDate(row.latestDate, 'MMM D, YYYY')}`}
              </span>
            </span>
            <span className="shrink-0 font-mono text-[15px] font-bold tabular-nums text-navy">
              {formatMoney(row.amount)}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
