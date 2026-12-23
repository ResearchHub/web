import { Building2, FlaskConical, Gift, RotateCw, type LucideIcon } from 'lucide-react';
import type { PoolSource } from '@/types/topicPool';
import { cn } from '@/utils/styles';
import { Faces } from './Backers';
import { formatUsd } from './format';
import { InfoTip, TipRow, TipTitle } from './InfoTip';

/** What stands for a source that has no logo, and its color as a layer of the pot. */
export const SOURCE_LOOK: Record<
  PoolSource['kind'],
  { Icon: LucideIcon; badge: string; layer: string }
> = {
  PARTNER: { Icon: Building2, badge: 'bg-navy text-white', layer: '#0b1530' },
  RESEARCHHUB: {
    Icon: FlaskConical,
    badge: 'bg-primary-100 text-primary-700',
    layer: '#3971ff',
  },
  GIFTS: { Icon: Gift, badge: 'bg-[#ffe08a] text-navy', layer: '#ffe08a' },
  CARRIED_OVER: { Icon: RotateCw, badge: 'bg-gray-200 text-navy', layer: '#c9ced8' },
};

const totalOf = (sources: readonly PoolSource[]) =>
  sources.reduce((sum, source) => sum + source.usd, 0);

/** A source as a round face: its logo, or an icon for its kind. */
export function SourceBadge({
  source,
  className,
}: {
  readonly source: PoolSource;
  readonly className?: string;
}) {
  const { Icon, badge } = SOURCE_LOOK[source.kind];
  return (
    <span
      className={cn(
        'flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full',
        badge,
        className
      )}
    >
      {source.imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={source.imageUrl} alt="" className="h-full w-full object-cover" />
      ) : (
        <Icon className="h-[60%] w-[60%]" aria-hidden />
      )}
    </span>
  );
}

/** Every source with its amount, for the inside of a tooltip. */
export function SourceList({ sources }: { readonly sources: readonly PoolSource[] }) {
  return (
    <ul className="mt-2.5 space-y-1.5">
      {sources.map((source) => (
        <TipRow
          key={source.label}
          face={<SourceBadge source={source} className="h-6 w-6 ring-1 ring-gray-200" />}
          name={source.label}
          figure={formatUsd(source.usd)}
        />
      ))}
    </ul>
  );
}

/** Who fills a pool, as overlapping badges. Hover or tap for each amount. */
export function SourceStack({
  sources,
  ringColorClass = 'ring-white',
}: {
  readonly sources: readonly PoolSource[];
  readonly ringColorClass?: string;
}) {
  if (sources.length === 0) return null;
  const total = formatUsd(totalOf(sources));
  return (
    <InfoTip
      content={
        <>
          <TipTitle figure={total}>In the pool right now</TipTitle>
          <SourceList sources={sources} />
        </>
      }
    >
      <button
        type="button"
        aria-label={`The pool’s ${total} comes from ${sources.map(({ label }) => label).join(', ')}`}
        className="flex rounded-full"
      >
        {sources.map((source, index) => (
          <SourceBadge
            key={source.label}
            source={source}
            className={cn('ring-2', ringColorClass, index > 0 && '-ml-2')}
          />
        ))}
      </button>
    </InfoTip>
  );
}

/** People first, then the bigger givers: the order of every breakdown, and of the pot from the top. */
const ORDER: PoolSource['kind'][] = ['GIFTS', 'CARRIED_OVER', 'RESEARCHHUB', 'PARTNER'];

export const inPotOrder = (sources: readonly PoolSource[]) =>
  [...sources].sort((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind));

/** Where the round's money came from, one source under another, on the blue panel. Hover or tap for who that is. */
export function SourceRows({ sources }: { readonly sources: readonly PoolSource[] }) {
  const total = totalOf(sources);
  return (
    <ul className="space-y-2.5">
      {inPotOrder(sources).map((source) => {
        const { count, sample } = source.people;
        const percent = (100 * source.usd) / total;
        return (
          <li key={source.label}>
            <InfoTip
              content={
                <>
                  <TipTitle figure={formatUsd(source.usd)}>{source.label}</TipTitle>
                  <p className="mt-1">
                    {source.about} {Math.round(percent)}% of the pool.
                  </p>
                  {count > 0 && (
                    <div className="mt-3">
                      <Faces people={sample} count={count} max={6} />
                    </div>
                  )}
                </>
              }
            >
              <button type="button" className="flex w-full items-center gap-3 text-left">
                <SourceBadge source={source} className="h-8 w-8 ring-2 ring-white" />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2.5 text-[16px] font-semibold leading-6">
                    {source.label}
                    {count > 0 && (
                      <Faces
                        people={sample}
                        count={count}
                        max={3}
                        size={20}
                        ringColorClass="ring-primary-500"
                      />
                    )}
                    <span className="ml-auto tabular-nums">{formatUsd(source.usd)}</span>
                  </span>
                  <span aria-hidden className="mt-1 block h-1.5 rounded-full bg-white/25">
                    <span
                      className="block h-full min-w-1.5 rounded-full bg-white transition-[width] duration-500"
                      style={{ width: `${percent}%` }}
                    />
                  </span>
                </span>
              </button>
            </InfoTip>
          </li>
        );
      })}
    </ul>
  );
}
