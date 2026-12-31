import { useId } from 'react';
import type { PoolSource } from '@/types/topicPool';
import { cn } from '@/utils/styles';
import { inPotOrder, SOURCE_LOOK } from './Sources';

const WIDTH = 200;
const CURVE = 17;
/** Empty glass above the money, and the foot below it. */
export const POT_HEAD = 52;
const FOOT = CURVE + 8;

const smile = (x0: number, x1: number, y: number) =>
  `M${x0} ${y} A${(x1 - x0) / 2} ${CURVE} 0 0 0 ${x1} ${y}`;

export interface PotLayer {
  source: PoolSource;
  /** Pixels down from the top of the money. */
  top: number;
  height: number;
}

/** How tall each source is in a pot whose money stands `height` pixels tall, from the top down. */
export function potLayers(sources: readonly PoolSource[], height: number): PotLayer[] {
  const total = sources.reduce((sum, { usd }) => sum + usd, 0);
  // Thinner than this and a small source can't be seen.
  const thinnest = Math.min(20, height * 0.06);
  const raw = inPotOrder(sources).map((source) => ({ source, share: source.usd / total }));
  const thin = raw.filter(({ share }) => share * height < thinnest);
  const left = height - thin.length * thinnest;
  const wide = raw.reduce((sum, { share }) => sum + (share * height < thinnest ? 0 : share), 0);
  let top = 0;
  return raw.map(({ source, share }) => {
    const tall = share * height < thinnest ? thinnest : (share / wide) * left;
    const layer = { source, top, height: tall };
    top += tall;
    return layer;
  });
}

/** The round's money as layers in a glass pot, drawn to scale. They rise as people give. */
export function Pot({
  sources,
  height,
  className,
}: {
  readonly sources: readonly PoolSource[];
  readonly height: number;
  readonly className?: string;
}) {
  const id = useId();
  const layers = potLayers(sources, height);
  const floor = POT_HEAD + height;
  const all = floor + FOOT;
  const slide = 'transition-transform duration-700 ease-out';
  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${all}`}
      preserveAspectRatio="none"
      height={all}
      aria-hidden
      className={cn('block shrink-0', className)}
    >
      <defs>
        <clipPath id={`${id}in`}>
          <path d={`M7 0 V${floor} ${smile(7, WIDTH - 7, floor).replace('M', 'L')} V0Z`} />
        </clipPath>
        <linearGradient id={`${id}shade`}>
          <stop offset="0" stopColor="#0b1530" stopOpacity=".3" />
          <stop offset=".1" stopColor="#0b1530" stopOpacity=".04" />
          <stop offset=".15" stopColor="#fff" stopOpacity=".42" />
          <stop offset=".22" stopColor="#fff" stopOpacity=".3" />
          <stop offset=".26" stopColor="#fff" stopOpacity=".04" />
          <stop offset=".55" stopColor="#fff" stopOpacity=".12" />
          <stop offset=".88" stopColor="#0b1530" stopOpacity=".05" />
          <stop offset="1" stopColor="#0b1530" stopOpacity=".32" />
        </linearGradient>
      </defs>
      <path
        d={`M3 ${CURVE + 4} V${floor + 3} ${smile(3, WIDTH - 3, floor + 3).replace('M', 'L')} V${CURVE + 4}Z`}
        fill="#dfe8ff"
        stroke="#c3d2f7"
        strokeWidth="2"
      />
      <g clipPath={`url(#${id}in)`}>
        {layers.map(({ source, top }, index) => (
          <g
            key={source.label}
            className={slide}
            style={{ transform: `translateY(${POT_HEAD + top}px)` }}
          >
            <path d={`${smile(7, WIDTH - 7, 0)} V900 H7Z`} fill={SOURCE_LOOK[source.kind].layer} />
            {index > 0 && (
              <path d={smile(7, WIDTH - 7, 0)} fill="none" stroke="#fff" strokeOpacity=".35" />
            )}
          </g>
        ))}
        <rect y={POT_HEAD} width={WIDTH} height={height + FOOT} fill={`url(#${id}shade)`} />
        <g style={{ transform: `translateY(${POT_HEAD}px)` }}>
          <ellipse
            cx={WIDTH / 2}
            rx={WIDTH / 2 - 7}
            ry={CURVE}
            fill={layers[0] && SOURCE_LOOK[layers[0].source.kind].layer}
          />
          <ellipse cx={WIDTH / 2} rx={WIDTH / 2 - 7} ry={CURVE} fill="#fff" fillOpacity=".28" />
        </g>
      </g>
      <ellipse
        cx={WIDTH / 2}
        cy={CURVE + 4}
        rx={WIDTH / 2 - 3}
        ry={CURVE}
        fill="#fff"
        fillOpacity=".35"
        stroke="#b9cbf7"
        strokeWidth="5"
      />
    </svg>
  );
}
