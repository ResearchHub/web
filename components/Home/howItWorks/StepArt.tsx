import type { ComponentType } from 'react';
import type { HomeStepId } from '../homeCopy';

/**
 * Each drawing fills its plate, which sets the size. Outlines are the brand
 * blue; amber is for what's worth something: the pencil, scores, money.
 */
const ART = 'h-full w-full overflow-visible';

const round = (value: number) => Math.round(value * 100) / 100;

/** A line of text on a page. */
function TextLine({ x1, x2, y }: { readonly x1: number; readonly x2: number; readonly y: number }) {
  return (
    <line
      x1={x1}
      x2={x2}
      y1={y}
      y2={y}
      className="stroke-gray-300"
      strokeWidth={1.8}
      strokeLinecap="round"
    />
  );
}

/** A five-point star on (cx, cy), in the amber the activity rows use for review scores. */
function Star({ cx, cy, r }: { readonly cx: number; readonly cy: number; readonly r: number }) {
  const points = Array.from({ length: 10 }, (_, i) => {
    const radius = i % 2 === 0 ? r : r * 0.45;
    const angle = (Math.PI / 5) * i - Math.PI / 2;
    return `${round(cx + radius * Math.cos(angle))},${round(cy + radius * Math.sin(angle))}`;
  }).join(' ');
  return (
    <polygon
      points={points}
      className="fill-amber-400 stroke-amber-400"
      strokeWidth={0.8}
      strokeLinejoin="round"
    />
  );
}

/** A gold coin outlined in blue, like the pencil. The $ keeps it from passing for ResearchCoin. */
function Coin({ cx, cy, r }: { readonly cx: number; readonly cy: number; readonly r: number }) {
  return (
    <g>
      <circle
        cx={cx}
        cy={cy}
        r={r}
        className="fill-amber-300 stroke-primary-500"
        strokeWidth={1.6}
      />
      <text
        x={cx}
        y={cy + r * 0.42}
        textAnchor="middle"
        fontSize={r * 1.25}
        fontWeight={700}
        className="fill-primary-600 font-sans"
      >
        $
      </text>
    </g>
  );
}

/** 1. A question, in the hero's italic serif, with a spark. */
function IdeaArt() {
  return (
    <svg viewBox="0 0 48 48" className={ART}>
      <path
        d="M14 10H30A8 8 0 0 1 38 18V25A8 8 0 0 1 30 33H21L14 40L15.5 33H14A8 8 0 0 1 6 25V18A8 8 0 0 1 14 10Z"
        className="fill-white stroke-primary-500"
        strokeWidth={2}
        strokeLinejoin="round"
      />
      <text
        x={22}
        y={28.5}
        textAnchor="middle"
        fontSize={17}
        className="fill-primary-600 font-serif font-semibold italic"
      >
        ?
      </text>
      <path
        d="M42.5 3.5L43.6 6.9L47 8L43.6 9.1L42.5 12.5L41.4 9.1L38 8L41.4 6.9Z"
        className="fill-primary-300"
      />
    </svg>
  );
}

/** A yellow pencil lying along the x axis, its point at the origin. */
function Pencil() {
  return (
    <g className="stroke-primary-500" strokeWidth={1.6} strokeLinejoin="round">
      <path d="M5.5 -3.2H18.5V3.2H5.5Z" className="fill-amber-300" />
      <path
        d="M18.5 -3.2H21.4A1 1 0 0 1 22.4 -2.2V2.2A1 1 0 0 1 21.4 3.2H18.5Z"
        className="fill-primary-100"
      />
      <path d="M0 0L5.5 -3.2V3.2Z" className="fill-white" />
      <path d="M0 0L2.2 -1.28V1.28Z" className="fill-primary-500" />
    </g>
  );
}

/** 2. Proposals being written: two pages, a pencil finishing the last line. */
function ProposalsArt() {
  return (
    <svg viewBox="0 0 48 48" className={ART}>
      <rect
        x={15}
        y={5}
        width={24}
        height={30}
        rx={3}
        className="fill-primary-50 stroke-primary-300"
        strokeWidth={1.8}
      />
      <rect
        x={8}
        y={11}
        width={24}
        height={31}
        rx={3}
        className="fill-white stroke-primary-500"
        strokeWidth={2}
      />
      <line
        x1={12.5}
        x2={22}
        y1={18}
        y2={18}
        className="stroke-primary-500"
        strokeWidth={2.2}
        strokeLinecap="round"
      />
      <TextLine x1={12.5} x2={27.5} y={24} />
      <TextLine x1={12.5} x2={25} y={29} />
      <TextLine x1={12.5} x2={20.5} y={34} />
      <g transform="translate(22.5 37.5) rotate(-42)">
        <Pencil />
      </g>
    </svg>
  );
}

/** 3. A proposal scored by a reviewer: their face on its corner, stars under its text. */
function ReviewArt() {
  return (
    <svg viewBox="0 0 48 48" className={ART}>
      <rect
        x={6}
        y={9}
        width={26}
        height={33}
        rx={3}
        className="fill-white stroke-primary-500"
        strokeWidth={2}
      />
      <TextLine x1={11} x2={23} y={16} />
      <TextLine x1={11} x2={27} y={21} />
      <TextLine x1={11} x2={21} y={26} />
      <Star cx={12.5} cy={34} r={3} />
      <Star cx={19} cy={34} r={3} />
      <Star cx={25.5} cy={34} r={3} />
      <circle
        cx={35.5}
        cy={13}
        r={9}
        className="fill-primary-50 stroke-primary-500"
        strokeWidth={2}
      />
      <circle cx={35.5} cy={10.6} r={3} className="fill-primary-500" />
      <path
        d="M30.4 18.9C30.6 16.1 32.8 14.6 35.5 14.6C38.2 14.6 40.4 16.1 40.6 18.9A7.8 7.8 0 0 1 30.4 18.9Z"
        className="fill-primary-500"
      />
    </svg>
  );
}

/** 4. A hand giving coins: lucide's hand-coins, doubled to this grid. */
function FundingArt() {
  return (
    <svg viewBox="0 0 48 48" className={ART}>
      <g
        transform="scale(2)"
        fill="none"
        className="stroke-primary-500"
        strokeWidth={1}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M11 15h2a2 2 0 1 0 0-4h-3c-.6 0-1.1.2-1.4.6L3 17" />
        <path d="m7 21 1.6-1.4c.3-.4.8-.6 1.4-.6h4c1.1 0 2.1-.4 2.8-1.2l4.6-4.4a2 2 0 0 0-2.75-2.91l-4.2 3.9" />
        <path d="m2 16 6 6" />
      </g>
      <Coin cx={32} cy={18} r={5.8} />
      <Coin cx={12} cy={10} r={6} />
    </svg>
  );
}

export const STEP_ART: Record<HomeStepId, ComponentType> = {
  idea: IdeaArt,
  proposals: ProposalsArt,
  review: ReviewArt,
  funding: FundingArt,
};
