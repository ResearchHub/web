import Image from 'next/image';
import { BadgeCheck, HandHeart, Play, Star } from 'lucide-react';
import { cn } from '@/utils/styles';

/**
 * A small scene for each of Explore's places, at the top of the panel beside
 * the list: what you'll find there, drawn in the site's own pieces. Static, so
 * opening the menu fetches nothing but these few images.
 */
export type ExploreVisualKey =
  | 'funding'
  | 'give'
  | 'peer-review'
  | 'journal'
  | 'token'
  | 'agents'
  | 'scicon';

const FRAME = 'relative h-[104px] overflow-hidden rounded-lg ring-1 ring-black/5';

/** A white card on the scene's ground. */
const CARD = 'rounded-lg bg-white shadow-sm ring-1 ring-black/5';

/** Grey bars where a card's words go. */
function Lines({ widths, className }: { readonly widths: string[]; readonly className?: string }) {
  return (
    <div className={cn('space-y-1', className)}>
      {widths.map((width, i) => (
        <div key={i} className={cn('h-1.5 rounded-full bg-gray-200', width)} />
      ))}
    </div>
  );
}

/** Open calls' covers, fanned out, with one raising: what /fund has. */
function Funding() {
  const cover =
    'absolute top-5 h-[60px] w-[104px] overflow-hidden rounded-md shadow-sm ring-1 ring-black/10';
  return (
    <div className={cn(FRAME, 'bg-primary-50')}>
      <div className={cn(cover, 'left-3 -rotate-6')}>
        <Image src="/lostlight/og.jpg" alt="" fill sizes="104px" className="object-cover" />
      </div>
      <div className={cn(cover, 'right-3 rotate-6')}>
        <Image src="/knots/og.jpg" alt="" fill sizes="104px" className="object-cover" />
      </div>
      <div className={cn(cover, 'left-1/2 top-3 h-[68px] w-[118px] -translate-x-1/2 shadow-md')}>
        <Image src="/consciousness/og.jpg" alt="" fill sizes="118px" className="object-cover" />
      </div>
      <span className="absolute bottom-2 left-1/2 flex -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-green-700 shadow-sm">
        <span className="h-1 w-8 overflow-hidden rounded-full bg-gray-100">
          <span className="block h-full w-2/3 rounded-full bg-green-500" />
        </span>
        Raising 67%
      </span>
    </div>
  );
}

/** A gift sent from a donor-advised fund, received. */
function Give() {
  return (
    <div className={cn(FRAME, 'flex items-center justify-center bg-rose-50')}>
      <div className={cn(CARD, 'w-44 p-2.5')}>
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-rose-100">
            <HandHeart className="h-4 w-4 text-rose-600" aria-hidden="true" />
          </span>
          <div className="leading-none">
            <p className="text-[10px] font-medium text-gray-500">Grant from your DAF</p>
            <p className="mt-1 text-[15px] font-semibold text-gray-900">$5,000</p>
          </div>
        </div>
        <Lines widths={['w-full', 'w-3/4']} className="mt-2.5" />
        <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-green-50 px-1.5 py-0.5 text-[10px] font-semibold text-green-700 ring-1 ring-green-200">
          <BadgeCheck className="h-3 w-3" aria-hidden="true" />
          Received
        </span>
      </div>
    </div>
  );
}

/** A review: four stars, accepted, $150. */
function PeerReview() {
  return (
    <div className={cn(FRAME, 'flex items-center justify-center bg-amber-50')}>
      <div className={cn(CARD, 'w-44 p-2.5')}>
        <div className="flex gap-0.5">
          {[0, 1, 2, 3, 4].map((i) => (
            <Star
              key={i}
              className={cn(
                'h-3.5 w-3.5',
                i < 4 ? 'fill-amber-400 text-amber-400' : 'text-gray-300'
              )}
              aria-hidden="true"
            />
          ))}
        </div>
        <Lines widths={['w-full', 'w-full', 'w-3/4']} className="mt-2" />
        <div className="mt-2 flex items-center justify-between">
          <span className="flex items-center gap-1 rounded-full bg-green-50 px-1.5 py-0.5 text-[10px] font-semibold text-green-700 ring-1 ring-green-200">
            <BadgeCheck className="h-3 w-3" aria-hidden="true" />
            Accepted
          </span>
          <span className="text-[11px] font-semibold text-gray-900">$150</span>
        </div>
      </div>
    </div>
  );
}

/** A published paper over the draft it was registered as. */
function Journal() {
  const sheet =
    'absolute top-3 h-[84px] w-[68px] rounded-sm bg-white p-2 shadow-sm ring-1 ring-black/5';
  return (
    <div className={cn(FRAME, 'bg-gray-100')}>
      <div className={cn(sheet, 'left-[calc(50%-58px)] -rotate-6 opacity-70')}>
        <Lines widths={['w-full', 'w-4/5', 'w-full', 'w-3/5']} />
      </div>
      <div className={cn(sheet, 'left-[calc(50%-24px)] rotate-3')}>
        <div className="h-2 w-full rounded-full bg-gray-700" />
        <div className="mt-1 h-2 w-3/4 rounded-full bg-gray-700" />
        <Lines widths={['w-full', 'w-full', 'w-4/5', 'w-full']} className="mt-2" />
      </div>
      <span className="absolute bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-primary-600 px-2 py-0.5 text-[10px] font-semibold text-white shadow-sm">
        Registered report
      </span>
    </div>
  );
}

/** The ResearchCoin mark, as a white coin on the token page's blue. */
function Token() {
  return (
    <div className={cn(FRAME, 'flex items-center justify-center bg-primary-600')}>
      <span className="absolute h-24 w-24 rounded-full border border-white/15" />
      <span className="absolute h-36 w-36 rounded-full border border-white/10" />
      <span className="relative flex h-14 w-14 items-center justify-center rounded-full bg-white shadow-md ring-4 ring-white/20">
        <Image src="/RSC.webp" alt="" width={34} height={34} />
      </span>
      <span className="absolute bottom-2 right-2 rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-semibold text-white">
        + Funding Credits
      </span>
    </div>
  );
}

/** An agent asked for open calls, and its answer. */
function Agents() {
  return (
    <div className={cn(FRAME, 'flex flex-col justify-center gap-1.5 bg-gray-900 px-3')}>
      <span className="self-end rounded-2xl rounded-br-sm bg-primary-600 px-2.5 py-1 text-[10px] text-white">
        Find open RFPs in neuroscience
      </span>
      <span className="flex items-start gap-1.5 self-start">
        <Image
          src="/flask.webp"
          alt=""
          width={16}
          height={16}
          className="mt-0.5 rounded-full bg-white p-0.5"
        />
        <span className="rounded-2xl rounded-tl-sm bg-white/10 px-2.5 py-1 text-[10px] text-white/90">
          3 open calls match. The largest…
        </span>
      </span>
    </div>
  );
}

/** SciCon's title card: the talks on /scicon. */
function Scicon() {
  return (
    <div className={cn(FRAME, 'bg-violet-950')}>
      <Image src="/scicon/og.jpg" alt="" fill sizes="224px" className="object-cover" />
    </div>
  );
}

const VISUALS: Record<ExploreVisualKey, () => React.JSX.Element> = {
  funding: Funding,
  give: Give,
  'peer-review': PeerReview,
  journal: Journal,
  token: Token,
  agents: Agents,
  scicon: Scicon,
};

export function ExploreVisual({ name }: { readonly name: ExploreVisualKey }) {
  const Visual = VISUALS[name];
  return <Visual />;
}

/**
 * The phone's version of each scene: one detail of it, close up, at the size
 * it's shown (96×48) beside a place's name, so it reads at a glance.
 */
const TILE = 'relative flex h-12 w-24 overflow-hidden rounded-lg ring-1 ring-black/5';

/** A call two-thirds raised. */
function FundingTile() {
  return (
    <div className={cn(TILE, 'flex-col justify-center gap-1 bg-primary-50 px-2.5')}>
      <span className="flex items-baseline justify-between">
        <span className="text-[13px] font-semibold leading-none text-gray-900">$42K</span>
        <span className="text-[10px] font-semibold leading-none text-green-700">67%</span>
      </span>
      <span className="h-1.5 overflow-hidden rounded-full bg-white ring-1 ring-black/5">
        <span className="block h-full w-2/3 rounded-full bg-green-500" />
      </span>
    </div>
  );
}

/** Four stars and what the review earned. */
function PeerReviewTile() {
  return (
    <div className={cn(TILE, 'flex-col items-center justify-center gap-1 bg-amber-50')}>
      <span className="flex gap-px">
        {[0, 1, 2, 3, 4].map((i) => (
          <Star
            key={i}
            className={cn('h-3 w-3', i < 4 ? 'fill-amber-400 text-amber-400' : 'text-amber-200')}
            aria-hidden="true"
          />
        ))}
      </span>
      <span className="text-[13px] font-semibold leading-none text-gray-900">$150</span>
    </div>
  );
}

/** The top of a published paper. */
function JournalTile() {
  return (
    <div className={cn(TILE, 'justify-center bg-gray-100')}>
      <div className="mt-2.5 h-14 w-16 rotate-3 rounded-sm bg-white p-1.5 shadow-sm ring-1 ring-black/5">
        <div className="h-1.5 w-full rounded-full bg-gray-700" />
        <div className="mt-1 h-1.5 w-3/4 rounded-full bg-gray-700" />
        <Lines widths={['w-full', 'w-4/5']} className="mt-1.5" />
      </div>
      <BadgeCheck
        className="absolute right-1.5 top-1.5 h-3.5 w-3.5 fill-primary-600 text-white"
        aria-hidden="true"
      />
    </div>
  );
}

/** The ResearchCoin mark, filling the tile. */
function TokenTile() {
  return (
    <div className={cn(TILE, 'items-center justify-center bg-primary-600')}>
      <span className="absolute h-16 w-16 rounded-full border border-white/15" />
      <span className="absolute h-24 w-24 rounded-full border border-white/10" />
      <span className="relative flex h-9 w-9 items-center justify-center rounded-full bg-white shadow-md ring-2 ring-white/25">
        <Image src="/RSC.webp" alt="" width={24} height={24} />
      </span>
    </div>
  );
}

/** A question put to an agent. */
function AgentsTile() {
  return (
    <div className={cn(TILE, 'flex-col justify-center gap-1 bg-gray-900 px-1.5')}>
      <span className="self-end rounded-xl rounded-br-sm bg-primary-600 px-2 py-0.5 text-[10px] text-white">
        Find RFPs
      </span>
      <span className="flex items-center gap-1 self-start">
        <Image
          src="/flask.webp"
          alt=""
          width={12}
          height={12}
          className="rounded-full bg-white p-px"
        />
        <span className="h-3 w-10 rounded-xl rounded-tl-sm bg-white/15" />
      </span>
    </div>
  );
}

/** A gift from a donor-advised fund. */
function GiveTile() {
  return (
    <div className={cn(TILE, 'items-center justify-center gap-1.5 bg-rose-50')}>
      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-rose-100">
        <HandHeart className="h-3.5 w-3.5 text-rose-600" aria-hidden="true" />
      </span>
      <span className="text-[13px] font-semibold leading-none text-gray-900">$5K</span>
    </div>
  );
}

/** SciCon's title card, to play. */
function SciconTile() {
  return (
    <div className={cn(TILE, 'items-center justify-center bg-violet-950')}>
      <Image src="/scicon/og.jpg" alt="" fill sizes="96px" className="object-cover" />
      <span className="relative flex h-6 w-6 items-center justify-center rounded-full bg-white/90 shadow-sm">
        <Play className="ml-px h-3 w-3 fill-violet-800 text-violet-800" aria-hidden="true" />
      </span>
    </div>
  );
}

const TILES: Record<ExploreVisualKey, () => React.JSX.Element> = {
  funding: FundingTile,
  give: GiveTile,
  'peer-review': PeerReviewTile,
  journal: JournalTile,
  token: TokenTile,
  agents: AgentsTile,
  scicon: SciconTile,
};

export function ExploreTile({ name }: { readonly name: ExploreVisualKey }) {
  const Tile = TILES[name];
  return (
    <span aria-hidden="true" className="block shrink-0">
      <Tile />
    </span>
  );
}
