'use client';

import type { ComponentType, ReactNode } from 'react';
import { FileCheck, PartyPopper, ShieldCheck, Sprout } from 'lucide-react';
import { Tooltip } from '@/components/ui/Tooltip';
import { useMoneyFormat } from '@/components/Funding/dashboard/lib/useMoneyFormat';
import type { AuthorProfile } from '@/types/authorProfile';
import type { AuthorProfileSummary } from '@/types/authorProfileSummary';
import { isWithinDays } from '@/utils/date';
import { cn } from '@/utils/styles';
import { plural } from './profileSections';

function RoleChip({
  icon: Icon,
  label,
  tip,
  className,
}: {
  readonly icon: ComponentType<{ className?: string }>;
  readonly label: string;
  readonly tip: ReactNode;
  readonly className: string;
}) {
  return (
    <Tooltip content={tip} position="bottom" width="w-max max-w-[320px]" wrapperAs="span">
      <span
        className={cn(
          'inline-flex h-6 cursor-default items-center gap-1.5 whitespace-nowrap rounded-md px-2 text-[12.5px] font-semibold lg:!h-[26px] lg:!px-[9px] lg:!text-[13px]',
          className
        )}
      >
        <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        {label}
      </span>
    </Tooltip>
  );
}

/** How long someone counts as a new member after joining. */
const NEW_MEMBER_DAYS = 30;

/**
 * The chips under a name, side by side, each explaining itself on hover:
 * Funder, Editor, Peer reviewer (left out for an editor, whose chip says more)
 * and New member, for an account in its first month.
 */
export function ProfileRoleChips({
  author,
  summary,
}: {
  readonly author: AuthorProfile;
  readonly summary: AuthorProfileSummary | null;
}) {
  const formatMoney = useMoneyFormat();
  const hubs = author.editorOfHubs ?? [];
  const isEditor = hubs.length > 0 || Boolean(author.isHubEditor);
  const isFunder = Boolean(summary?.roles.isFunder);
  const isPeerReviewer = Boolean(summary?.roles.isPeerReviewer) && !isEditor;
  // An imported author nobody has claimed is not a member, however new the record.
  const isNew =
    author.isClaimed && !!author.createdDate && isWithinDays(author.createdDate, NEW_MEMBER_DAYS);
  if (!isFunder && !isEditor && !isPeerReviewer && !isNew) return null;

  const gave =
    summary && summary.given.usd > 0
      ? `Gave ${formatMoney(summary.given)} to ${plural(summary.fundedCount, 'project')}`
      : '';
  const posted = summary && summary.rfpsCount > 0 ? plural(summary.rfpsCount, 'RFP') : '';
  const funderTip = gave && posted ? `${gave} · posted ${posted}` : gave || `Posted ${posted}`;
  const assessed = summary?.assessedPeerReviewsCount ?? 0;
  const written = summary?.peerReviewsCount ?? 0;
  const reviewerTip =
    written > assessed
      ? `${plural(written, 'peer review')}, ${assessed} assessed by ResearchHub Foundation editors`
      : `${plural(assessed, 'peer review')} assessed by ResearchHub Foundation editors`;
  const hubNames = hubs.map((hub) => hub.name);
  const editorLabel =
    hubNames.length === 0
      ? 'Editor'
      : `Editor · ${hubNames[0]}${hubNames.length > 1 ? ` +${hubNames.length - 1}` : ''}`;

  return (
    <div className="mb-0.5 mt-1 flex flex-wrap items-center gap-1.5">
      {isFunder && (
        <RoleChip
          icon={Sprout}
          label="Funder"
          tip={funderTip}
          className="bg-emerald-50 text-emerald-700"
        />
      )}
      {isEditor && (
        <RoleChip
          icon={ShieldCheck}
          label={editorLabel}
          tip={
            hubNames.length > 0
              ? `Editor of ${hubNames.map((name) => `${name} hub`).join(', ')}`
              : 'Hub editor'
          }
          className="bg-indigo-50 text-blue-900"
        />
      )}
      {isPeerReviewer && (
        <RoleChip
          icon={FileCheck}
          label="Peer reviewer"
          tip={reviewerTip}
          className="bg-amber-50 text-amber-800"
        />
      )}
      {isNew && (
        <RoleChip
          icon={PartyPopper}
          label="New member"
          tip={`Joined ResearchHub in the last ${NEW_MEMBER_DAYS} days`}
          className="bg-slate-100 text-slate-700"
        />
      )}
    </div>
  );
}
