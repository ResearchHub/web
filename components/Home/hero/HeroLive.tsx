import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { cn } from '@/utils/styles';
import { HOME_COLUMN_LABEL, HOME_COLUMNS } from '../homeLayout';
import { HomePromptBox } from '../HomePromptBox';
import { HomeSteps } from '../HomeSteps';
import { usd } from '../OpenFundingCard';
import type { OpenFunding } from '../useOpenFunding';
import { AUDIENCES, Faces, HERO_LEDE, HERO_TITLE } from './heroParts';
import { openFundingTotals, topFundingMatch, type FundingMatch } from './openFundingTotals';

function Stat({ value, label }: { readonly value: string | number; readonly label: string }) {
  return (
    <div className="min-w-0">
      <p className="text-[17px] font-semibold leading-tight tracking-tight text-gray-900">
        {value}
      </p>
      <p className="text-[12.5px] text-gray-500">{label}</p>
    </div>
  );
}

/** A funder on the left, the scientists who answered on the right, the RFP between them. */
function Match({ match }: { readonly match: FundingMatch }) {
  const { funders, scientists } = AUDIENCES;
  return (
    <Link
      href={match.href}
      className="group/match block rounded-xl border border-gray-100 bg-gray-50/70 p-3 transition-colors hover:border-gray-200 hover:bg-gray-50"
    >
      <div className="flex items-center gap-2 text-[11.5px] font-semibold uppercase tracking-wider">
        <span className={cn('flex items-center gap-1', funders.ink)}>
          <funders.icon className="h-3.5 w-3.5" aria-hidden />
          Funder
        </span>
        <span
          aria-hidden
          className="h-px flex-1 bg-gradient-to-r from-primary-200 to-emerald-200"
        />
        <span className={cn('flex items-center gap-1', scientists.ink)}>
          Scientists
          <scientists.icon className="h-3.5 w-3.5" aria-hidden />
        </span>
      </div>
      <div className="mt-2 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5 text-[12.5px] text-gray-600">
          <Avatar src={match.funder.image} alt={match.funder.name} size={20} disableTooltip />
          <span className="truncate">{match.funder.name}</span>
        </div>
        <div className="flex shrink-0 items-center gap-1.5 text-[12.5px] text-gray-600">
          <Faces faces={match.applicantFaces.slice(0, 3)} />
          {match.applicants} applied
        </div>
      </div>
      <p className="mt-2 line-clamp-2 text-[13.5px] font-semibold leading-snug text-gray-900 group-hover/match:underline">
        {match.title}
      </p>
      <p className="mt-0.5 text-[12.5px] text-gray-500">{usd(match.usd)} to fund it</p>
    </Link>
  );
}

function LivePanel({ openFunding }: { readonly openFunding: OpenFunding }) {
  const totals = openFundingTotals(openFunding.entries);
  const match = topFundingMatch(openFunding.entries);
  return (
    <div className="min-w-0">
      <p className={cn('mb-3 flex items-center gap-2', HOME_COLUMN_LABEL)}>
        <span aria-hidden className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60 motion-reduce:animate-none" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
        </span>
        Open on ResearchHub now
      </p>
      {openFunding.isLoading ? (
        <div className="h-[220px] animate-pulse rounded-2xl bg-gray-100" aria-busy />
      ) : (
        <div className="rounded-2xl border border-gray-200 bg-white p-4">
          <p className="text-[28px] font-semibold leading-none tracking-tight text-gray-900">
            {usd(totals.usd)}
          </p>
          <p className="mt-1 text-[13px] text-gray-500">in open funding opportunities</p>
          <div className="mt-3 grid grid-cols-2 gap-3 border-t border-gray-100 pt-3">
            <Stat value={totals.rfps} label="open RFPs" />
            <Stat value={totals.proposals} label="proposals sent" />
          </div>
          {match && (
            <div className="mt-3">
              <Match match={match} />
            </div>
          )}
          <Link
            href="#open"
            className="mt-3 flex items-center gap-1 text-[13px] font-medium text-primary-600 hover:underline"
          >
            See them all
            <ArrowRight className="h-3.5 w-3.5" aria-hidden />
          </Link>
        </div>
      )}
    </div>
  );
}

/**
 * Live: today's question and prompt, with what is open right now beside them:
 * how much, how many RFPs and proposals, and one funder with the scientists
 * who answered.
 */
export function HeroLive({ openFunding }: { readonly openFunding: OpenFunding }) {
  return (
    <div className={cn('grid grid-cols-1 gap-6 lg:!items-center lg:!gap-9', HOME_COLUMNS)}>
      <div className="min-w-0">
        <h1 className={HERO_TITLE}>
          What should science <em className="text-primary-600">find out next?</em>
        </h1>
        <p className={cn(HERO_LEDE, 'mb-4 tablet:!mb-[18px]')}>
          ResearchHub connects funders with the scientists who can answer their questions. Describe
          yours and we’ll draft a funding opportunity.
        </p>
        <HomePromptBox label="What should science find out next?" />
      </div>
      {/* With nothing to count (the feed failed, or nothing is open), how it works instead. */}
      {openFunding.isLoading || openFunding.entries.length > 0 ? (
        <LivePanel openFunding={openFunding} />
      ) : (
        <HomeSteps />
      )}
    </div>
  );
}
