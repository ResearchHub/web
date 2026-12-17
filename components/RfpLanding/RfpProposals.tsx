import type { ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowDown, ArrowRight, ArrowUpRight } from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { AuthorTooltip } from '@/components/ui/AuthorTooltip';
import { AvatarStack } from '@/components/ui/AvatarStack';
import { formatDate } from '@/utils/date';
import { cn } from '@/utils/styles';
import { formatUsd, formatUsdShort, type LiveRfpView, type RfpProposal } from './liveRfp';
import { PROPOSALS_ANCHOR, themeStyle, type ProposalsTheme } from './proposalsTheme';
import { HERO_CTA_ATTR } from './tabs/tabs';

/**
 * The RFP's proposals on its landing page, in two places: a line in the
 * hero's box (`HeroPeople`: who has backed it, who has applied) that links to
 * the Proposals tab (`RfpProposalsSection asTab`), where the proposals are
 * listed beside what has been raised and the top backers, as /consciousness
 * does. Everything comes from the RFP post the page has already loaded, so
 * none of it makes a request of its own.
 */

export interface Noun {
  one: string;
  many: string;
}

const plural = (n: number, noun: Noun) => `${n} ${n === 1 ? noun.one : noun.many}`;

/**
 * The line in the hero's box: the applicants' faces, the count and the
 * newest title, linking down to the list. Nothing while there are none.
 */
export function ProposalsPreview({
  proposals,
  count,
  noun,
  theme,
  className,
}: {
  proposals: RfpProposal[];
  count: number;
  noun: Noun;
  theme: string | ProposalsTheme;
  className?: string;
}) {
  if (count === 0) return null;
  const newest = proposals[0];
  return (
    <a
      href={`#${PROPOSALS_ANCHOR}`}
      style={themeStyle(theme)}
      className={cn(
        'group mt-4 flex items-center gap-3 border-t border-[color:var(--rp-line)] pt-4 text-left',
        className
      )}
    >
      {proposals.length > 0 && (
        <span className="flex shrink-0 -space-x-2">
          {proposals.slice(0, 3).map((p) => (
            <span
              key={p.id}
              className="flex rounded-full ring-2 ring-[rgb(var(--rp-text-rgb)/0.12)]"
            >
              <Avatar src={p.applicant.avatarUrl} alt={p.applicant.name} size={28} disableTooltip />
            </span>
          ))}
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="block text-[14px] font-semibold text-[var(--rp-text)] underline decoration-[color:var(--rp-line-2)] underline-offset-4 group-hover:decoration-current">
          {plural(count, noun)} so far
        </span>
        {newest && (
          <span className="mt-0.5 block truncate text-[13px] text-[var(--rp-mute)]">
            Newest: {newest.title}
          </span>
        )}
      </span>
      <ArrowDown
        aria-hidden
        className="h-4 w-4 shrink-0 text-[var(--rp-soft)] transition-transform group-hover:translate-y-0.5"
      />
    </a>
  );
}

/** Overlapping faces of the top backers, each opening who they are. */
function BackerFaces({
  backers,
  size,
  max,
  ringClass,
}: {
  backers: LiveRfpView['backers'];
  size: number;
  max: number;
  ringClass: string;
}) {
  if (backers.length === 0) return null;
  return (
    <span className="flex shrink-0 -space-x-2">
      {backers.slice(0, max).map((b) => (
        <span key={b.id} className={cn('relative flex rounded-full ring-2 hover:z-10', ringClass)}>
          <AuthorTooltip authorId={b.authorId} placement="top">
            <Avatar
              src={b.avatarUrl}
              alt={b.name}
              size={size}
              authorId={b.authorId}
              disableTooltip
            />
          </AuthorTooltip>
        </span>
      ))}
    </span>
  );
}

/**
 * Who is in so far, on one line in the hero's box: the backers' faces and
 * how many, and the applicants' faces and how many proposals, linking to the
 * Proposals tab. The narrowest phones break it between the two.
 */
export function HeroPeople({
  rfp,
  noun,
  theme,
  ringClass = 'ring-[var(--rp-ground-2)]',
  className,
}: {
  rfp: Pick<LiveRfpView, 'backers' | 'backerCount' | 'proposals' | 'proposalCount'>;
  noun: Noun;
  theme: string | ProposalsTheme;
  /** The faces' rings: the box's own ground. */
  ringClass?: string;
  className?: string;
}) {
  return (
    // A div, not a p: the faces are avatars in tooltips, which are divs.
    <div
      style={themeStyle(theme)}
      className={cn(
        'mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 whitespace-nowrap text-[13.5px] text-[var(--rp-soft)] tablet:gap-x-6',
        className
      )}
    >
      <span className="flex items-center gap-2">
        <span className="flex tablet:hidden">
          <BackerFaces backers={rfp.backers} size={22} max={2} ringClass={ringClass} />
        </span>
        <span className="hidden tablet:flex">
          <BackerFaces backers={rfp.backers} size={24} max={4} ringClass={ringClass} />
        </span>
        <span className="tabular-nums">
          {rfp.backerCount > 0
            ? plural(rfp.backerCount, { one: 'backer', many: 'backers' })
            : 'Be the first backer'}
        </span>
      </span>
      {rfp.proposalCount > 0 ? (
        <a href={`#${PROPOSALS_ANCHOR}`} className="group flex items-center gap-2">
          <AvatarStack
            items={rfp.proposals.map((p) => ({
              src: p.applicant.avatarUrl ?? '',
              alt: p.applicant.name,
            }))}
            size={24}
            maxItems={3}
            showLabel={false}
            disableTooltip
            ringColorClass={ringClass}
          />
          <span className="tabular-nums underline decoration-[color:var(--rp-line-2)] underline-offset-4 group-hover:decoration-current">
            {plural(rfp.proposalCount, noun)}
          </span>
        </a>
      ) : (
        <span>No {noun.many} yet</span>
      )}
    </div>
  );
}

/**
 * One proposal: who sent it and when, its title, its cover image when it has
 * one and, when it raises money, how far it has come.
 */
function ProposalRow({ p }: { p: RfpProposal }) {
  const share = p.raisedUsd != null && p.goalUsd ? Math.min(1, p.raisedUsd / p.goalUsd) : null;
  return (
    <li>
      <Link href={p.href} className="group flex items-start gap-4 py-4">
        <Avatar src={p.applicant.avatarUrl} alt={p.applicant.name} size={40} disableTooltip />
        <div className="min-w-0 flex-1">
          <p className="line-clamp-2 text-[16px] leading-snug text-[var(--rp-text)] group-hover:underline group-hover:decoration-[color:var(--rp-line-2)] group-hover:underline-offset-4">
            {p.title}
          </p>
          {/* Name and date on one line from tablet up; on phones the date goes under the name. */}
          <p className="mt-1 flex flex-col text-[13px] text-[var(--rp-mute)] tablet:flex-row tablet:gap-1.5">
            <span className="truncate">{p.applicant.name}</span>
            {p.addedAt && (
              <time dateTime={p.addedAt} className="whitespace-nowrap">
                <span aria-hidden className="mr-1.5 hidden opacity-60 tablet:inline">
                  ·
                </span>
                Added {formatDate(p.addedAt)}
              </time>
            )}
          </p>
          {p.raisedUsd === 0 && (
            <p className="mt-1.5 text-[12.5px] text-[var(--rp-soft)]">Not funded yet</p>
          )}
          {!!p.raisedUsd && (
            <div className="mt-2 flex items-center gap-3 text-[12.5px] tabular-nums text-[var(--rp-soft)]">
              {share != null && (
                <span
                  aria-hidden
                  className="h-1 w-14 shrink-0 overflow-hidden rounded-full bg-[rgb(var(--rp-text-rgb)/0.1)] tablet:w-24"
                >
                  <span
                    className="block h-full rounded-full bg-[var(--rp-accent)]"
                    style={{ width: `${Math.max(share * 100, 2)}%` }}
                  />
                </span>
              )}
              <span className="whitespace-nowrap">
                {formatUsdShort(p.raisedUsd)}
                {p.goalUsd ? ` of ${formatUsdShort(p.goalUsd)}` : ''}
                {p.funded && ' · funded'}
              </span>
            </div>
          )}
        </div>
        {p.imageUrl && (
          <Image
            src={p.imageUrl}
            alt=""
            width={288}
            height={216}
            unoptimized
            className="aspect-[4/3] w-20 shrink-0 rounded-[10px] border border-[color:var(--rp-line)] object-cover tablet:w-36"
          />
        )}
      </Link>
    </li>
  );
}

/**
 * The proposals as a list: the count as the headline, the newest six, "See
 * all" on the RFP's page past six, and `action` (the page's apply button)
 * under them. With none yet, the headline invites the first.
 */
export function ProposalList({
  proposals,
  count,
  noun,
  rfpHref,
  theme,
  headingClass,
  action,
  shown = 6,
}: {
  proposals: RfpProposal[];
  count: number;
  noun: Noun;
  rfpHref: string | null;
  theme: string | ProposalsTheme;
  /** The headline's classes: the page's display face and size. */
  headingClass: string;
  action?: ReactNode;
  shown?: number;
}) {
  return (
    <div style={themeStyle(theme)}>
      <h2 id="proposals-title" className={cn('max-w-[14em] text-[var(--rp-text)]', headingClass)}>
        {count === 0 ? (
          <>
            No {noun.many} yet. <em>The first one sets the bar.</em>
          </>
        ) : (
          <>
            {plural(count, noun)} <em>so far.</em>
          </>
        )}
      </h2>
      {proposals.length > 0 && (
        <ul className="mt-8 divide-y divide-[color:var(--rp-line)] border-y border-[color:var(--rp-line)]">
          {proposals.slice(0, shown).map((p) => (
            <ProposalRow key={p.id} p={p} />
          ))}
        </ul>
      )}
      {rfpHref && count > shown && (
        <Link
          href={rfpHref}
          className="group mt-5 inline-flex items-center gap-2 text-[15px] font-medium text-[var(--rp-text)] underline decoration-[color:var(--rp-line-2)] underline-offset-4 hover:decoration-current"
        >
          See all {plural(count, noun)} on the RFP page
          <ArrowRight
            aria-hidden
            className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
          />
        </Link>
      )}
      {action && <div className="mt-8">{action}</div>}
    </div>
  );
}

/**
 * A backer's face and name as one target: hovering either shows who they are
 * (the app's author card) and a click opens their profile. A backer without a
 * profile is just the face and the name.
 */
export function BackerName({
  backer,
  size = 30,
}: {
  backer: { name: string; avatarUrl: string | null; authorId?: number };
  size?: number;
}) {
  const face = <Avatar src={backer.avatarUrl} alt={backer.name} size={size} disableTooltip />;
  if (!backer.authorId) {
    return (
      <span className="flex min-w-0 flex-1 items-center gap-3">
        {face}
        <span className="min-w-0 truncate">{backer.name}</span>
      </span>
    );
  }
  return (
    <span className="flex min-w-0 flex-1">
      <AuthorTooltip authorId={backer.authorId}>
        <Link
          href={`/author/${backer.authorId}`}
          prefetch={false}
          className="group flex min-w-0 items-center gap-3"
        >
          {face}
          <span className="min-w-0 truncate group-hover:underline group-hover:decoration-current/40 group-hover:underline-offset-4">
            {backer.name}
          </span>
        </Link>
      </AuthorTooltip>
    </span>
  );
}

/**
 * Beside the list: what has been raised for the call, who put it up, the
 * top backers with what each gave, `action` (the page's fund button) and a
 * link to the RFP's own page.
 */
export function BackersPanel({
  rfp,
  theme,
  amountClass,
  action,
}: {
  rfp: Pick<LiveRfpView, 'totalUsd' | 'funder' | 'backers' | 'backerCount' | 'rfpHref'>;
  theme: string | ProposalsTheme;
  /** The big amount's classes: the page's display face. */
  amountClass: string;
  action?: ReactNode;
}) {
  const top = rfp.backers.slice(0, 8);
  const more = rfp.backerCount - top.length;
  return (
    <aside
      aria-label="Funding"
      style={themeStyle(theme)}
      className="rounded-[20px] border border-[color:var(--rp-line)] bg-[var(--rp-ground-2)] p-6 tablet:p-7"
    >
      <p className="text-[14px] text-[var(--rp-mute)]">Raised so far</p>
      <p
        className={cn(
          'mt-1 text-[48px] leading-none tabular-nums text-[var(--rp-text)]',
          amountClass
        )}
      >
        {formatUsd(rfp.totalUsd)}
      </p>
      {rfp.funder && (
        <p className="mt-3 text-[14.5px] text-[var(--rp-soft)]">
          Funded by{' '}
          {rfp.funder.profileHref ? (
            <Link
              href={rfp.funder.profileHref}
              className="font-semibold text-[var(--rp-text)] underline decoration-[color:var(--rp-line-2)] underline-offset-4 hover:decoration-current"
            >
              {rfp.funder.name}
            </Link>
          ) : (
            <span className="font-semibold text-[var(--rp-text)]">{rfp.funder.name}</span>
          )}
          {rfp.backerCount > 0 &&
            ` and ${rfp.backerCount} ${rfp.backerCount === 1 ? 'backer' : 'backers'}`}
        </p>
      )}

      {action && <div className="mt-6">{action}</div>}

      {top.length > 0 && (
        <div className="mt-7 border-t border-[color:var(--rp-line)] pt-5">
          <p className="text-[13px] text-[var(--rp-mute)]">Top backers</p>
          <ul className="mt-3 space-y-3">
            {top.map((b) => (
              <li key={b.id} className="flex items-center gap-3 text-[15px] text-[var(--rp-text)]">
                <BackerName backer={b} />
                <span className="tabular-nums text-[var(--rp-soft)]">{formatUsd(b.amountUsd)}</span>
              </li>
            ))}
          </ul>
          {more > 0 && (
            <p className="mt-3 text-[13.5px] text-[var(--rp-mute)]">
              and {more} more {more === 1 ? 'backer' : 'backers'}
            </p>
          )}
        </div>
      )}

      {rfp.rfpHref && (
        <Link
          href={rfp.rfpHref}
          className="mt-6 inline-flex items-center gap-1.5 text-[13.5px] font-medium text-[var(--rp-soft)] hover:text-[var(--rp-text)]"
        >
          View the RFP page
          <ArrowUpRight aria-hidden className="h-3.5 w-3.5" />
        </Link>
      )}
    </aside>
  );
}

/**
 * The proposals section: the list on the left, the money and the top
 * backers on the right (stacked on phones). It renders once the RFP is
 * loaded, with an invitation in place of the list while there are no
 * proposals. `pool={false}` leaves the panel out, for a call with one funder
 * and nothing to add (then the section waits for its first proposal).
 * `asTab` sets it as the whole of the Proposals tab: the page's first button
 * there is marked for the pinned bar (`HERO_CTA_ATTR`), and with no
 * proposals it still invites the first.
 */
export function RfpProposalsSection({
  rfp,
  noun,
  theme,
  displayClass,
  apply,
  fund,
  pool = true,
  asTab = false,
}: {
  rfp: Pick<
    LiveRfpView,
    | 'grantId'
    | 'proposals'
    | 'proposalCount'
    | 'rfpHref'
    | 'totalUsd'
    | 'funder'
    | 'backers'
    | 'backerCount'
  >;
  noun: Noun;
  theme: string | ProposalsTheme;
  /** The page's display face. */
  displayClass: string;
  apply?: ReactNode;
  fund?: ReactNode;
  pool?: boolean;
  /** The Proposals tab, where it is the whole page and not a section among others. */
  asTab?: boolean;
}) {
  if (rfp.grantId == null) return null;
  if (!asTab && !pool && rfp.proposalCount === 0) return null;
  // The tab's first button: the pool's, or applying when there is no pool.
  const marked = (node: ReactNode) =>
    asTab && node ? <div {...{ [HERO_CTA_ATTR]: true }}>{node}</div> : node;
  return (
    <section
      id={asTab ? undefined : PROPOSALS_ANCHOR}
      aria-labelledby="proposals-title"
      className={
        asTab ? 'pb-16 pt-10 tablet:pb-32 tablet:pt-16' : 'scroll-mt-10 py-16 tablet:py-28'
      }
    >
      <div className="mx-auto grid w-full max-w-[1200px] grid-cols-1 gap-12 px-5 tablet:px-10 content-md:grid-cols-12 content-md:gap-16 content-lg:px-12">
        <div className={pool ? 'content-md:col-span-7' : 'content-md:col-span-12'}>
          <ProposalList
            proposals={rfp.proposals}
            count={rfp.proposalCount}
            noun={noun}
            rfpHref={rfp.rfpHref}
            theme={theme}
            headingClass={cn(displayClass, 'text-[clamp(32px,4vw,52px)] leading-[1.04]')}
            action={pool ? apply : marked(apply)}
          />
        </div>
        {pool && (
          <div className="content-md:col-span-5">
            <BackersPanel
              rfp={rfp}
              theme={theme}
              amountClass={displayClass}
              action={marked(fund)}
            />
          </div>
        )}
      </div>
    </section>
  );
}
