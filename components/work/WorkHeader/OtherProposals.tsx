'use client';

import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, ChevronDown } from 'lucide-react';
import { formatUsdShort, type RfpProposal } from '@/components/RfpLanding/liveRfp';
import { AvatarStack } from '@/components/ui/AvatarStack';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/Popover';
import { useRfpProposals } from '@/hooks/useRfpProposals';
import type { Work } from '@/types/work';
import { getLinkedGrantLink } from '../lib/linkedGrant';

/** How far a proposal has come, in a few words. */
function raisedLine(p: RfpProposal): string {
  if (p.funded) return 'Funded';
  if (!p.raisedUsd) return 'Not funded yet';
  return `${formatUsdShort(p.raisedUsd)}${p.goalUsd ? ` of ${formatUsdShort(p.goalUsd)}` : ''}`;
}

/** One proposal in the panel: its cover, title, and who sent it and how far it has come. */
function ProposalItem({ p }: { p: RfpProposal }) {
  return (
    <li>
      <Link href={p.href} className="group flex items-start gap-3 py-2.5">
        {p.imageUrl ? (
          <Image
            src={p.imageUrl}
            alt=""
            width={240}
            height={180}
            unoptimized
            className="aspect-[4/3] w-14 shrink-0 rounded-md border border-gray-200 object-cover"
          />
        ) : (
          <span aria-hidden className="block aspect-[4/3] w-14 shrink-0 rounded-md bg-gray-100" />
        )}
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 text-[13.5px] font-medium leading-snug text-gray-900 group-hover:underline group-hover:decoration-gray-300 group-hover:underline-offset-2">
            {p.title}
          </span>
          <span className="mt-0.5 block truncate text-[12.5px] text-gray-500">
            {p.applicant.name} · {raisedLine(p)}
          </span>
        </span>
      </Link>
    </li>
  );
}

/**
 * On the "In response to" line over a proposal's title: the faces of the
 * RFP's other applicants and "8 other proposals", which opens them in a
 * panel, ranked as the RFP's page ranks them. Fetched once the page has
 * rendered; until then, and when the RFP has no others, nothing.
 */
export function OtherProposals({ work }: { work: Work }) {
  const all = useRfpProposals(work.linkedGrant?.id);
  const { title, href } = getLinkedGrantLink(work);
  const others = all?.filter((p) => p.postId !== work.id) ?? [];
  if (!all || others.length === 0) return null;

  return (
    <Popover>
      <PopoverTrigger className="ml-1 inline-flex items-center gap-1.5 align-middle font-medium text-gray-900 hover:text-primary-700">
        {/* On phones the line wraps here, so no dot starts the new line. */}
        <span aria-hidden className="hidden text-gray-400 tablet:inline">
          ·
        </span>
        <AvatarStack
          items={others.map((p) => ({ src: p.applicant.avatarUrl ?? '', alt: p.applicant.name }))}
          size={18}
          maxItems={3}
          spacing={-6}
          showLabel={false}
          disableTooltip
          ringColorClass="ring-white"
        />
        {others.length} other {others.length === 1 ? 'proposal' : 'proposals'}
        <ChevronDown className="h-3.5 w-3.5 text-gray-500" aria-hidden />
      </PopoverTrigger>
      <PopoverContent className="w-[380px] max-w-[calc(100vw-2rem)] p-4">
        <p className="text-[15px] font-semibold text-gray-900">Other proposals to this RFP</p>
        {title && <p className="mt-0.5 text-[13px] text-gray-500">{title}</p>}
        <ul className="mt-2 max-h-[340px] divide-y divide-gray-100 overflow-y-auto">
          {others.map((p) => (
            <ProposalItem key={p.id} p={p} />
          ))}
        </ul>
        {href && (
          <Link
            href={href}
            className="group mt-2 inline-flex items-center gap-1 text-[13px] font-semibold text-primary-700 hover:text-primary-800"
          >
            See all {all.length} proposals
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
        )}
      </PopoverContent>
    </Popover>
  );
}
