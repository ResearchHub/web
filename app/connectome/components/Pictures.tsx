import type { CSSProperties, ReactNode } from 'react';
import { cn } from '@/utils/styles';

/**
 * The page's small pictures: one for each brain in the row (`IdeaIcon`), one
 * for each step of the map in the list (`ItemPicture`) and one for each step
 * of the timeline (`TimelineIcon`). Every item gets its own; none is shared,
 * and none is a stock icon.
 *
 * They are drawn in the page's own line: the text colour for what is there,
 * magenta for the one part the item is about, which is always the part that
 * has been stained, cut, imaged, traced or checked. Each is drawn complete;
 * where motion is welcome that part runs one slow loop (`cn-pic-*` in
 * connectome.css). They are pictures of the idea, not of any result, and
 * they carry no words: the text beside each says what it is, so they are
 * hidden from assistive technology.
 */

export const INK = {
  fill: 'none',
  stroke: 'var(--cn-text)',
  strokeOpacity: 0.62,
  strokeWidth: 1.4,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;
export const FAINT = { ...INK, strokeOpacity: 0.24 } as const;
export const ACCENT = { ...INK, stroke: 'var(--cn-accent)', strokeOpacity: 1 } as const;
export const SECOND = { ...INK, stroke: 'var(--cn-ink-2)', strokeOpacity: 1 } as const;

/** A part's turn in its picture's sequence, and how far a sliding part travels. */
const turn = (i: number) => ({ '--i': i }) as CSSProperties;
export const travel = (dx: number, dy = 0) =>
  ({ '--dx': `${dx}px`, '--dy': `${dy}px` }) as CSSProperties;

/** An item's picture: wide, to sit beside a few lines of text. */
function Frame({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 280 124" className="block h-auto w-full" aria-hidden>
      {children}
    </svg>
  );
}

/**
 * The soft glow the pictures share. `page.tsx` mounts it once, above every
 * section; each picture refers to it by id.
 */
export function PictureDefs() {
  return (
    <svg aria-hidden width={0} height={0} className="absolute">
      <defs>
        <radialGradient id="cn-glow">
          <stop offset="0" stopColor="var(--cn-accent)" stopOpacity="0.55" />
          <stop offset="1" stopColor="var(--cn-accent)" stopOpacity="0" />
        </radialGradient>
      </defs>
    </svg>
  );
}

const Glow = ({ x, y, r }: { x: number; y: number; r: number }) => (
  <circle cx={x} cy={y} r={r} fill="url(#cn-glow)" />
);

/* The kit ------------------------------------------------------------------ */

/**
 * A small mammal's brain seen from its left side, nose to the left, in a box
 * 100 wide and 62 high: the olfactory bulb in front, the smooth dome of the
 * cerebrum, the ridged cerebellum behind it, the brainstem running down.
 * `children` are drawn inside it, in the same box.
 */
function Brain({
  x,
  y,
  scale = 1,
  children,
}: {
  x: number;
  y: number;
  scale?: number;
  children?: ReactNode;
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <path
        d="M4 36C1 32 3 26 9 25C12 12 30 3 52 4C66 5 75 12 77 20C84 16 96 20 96 30C96 38 91 42 85 42C87 48 90 54 92 60L82 60C79 52 73 46 65 44C48 46 28 44 16 40C11 40 7 39 4 36Z"
        {...INK}
        vectorEffect="non-scaling-stroke"
      />
      <path
        d="M77 20C76 28 73 36 68 43M11 26C13 30 14 35 15 40M82 22C81 28 82 34 85 40M88 21C88 27 89 33 91 37"
        {...FAINT}
        vectorEffect="non-scaling-stroke"
      />
      {children}
    </g>
  );
}

/** A screen on its stand; its glass is `w` by `h`, from (x, y). */
function Screen({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  const mid = x + w / 2;
  return (
    <g {...INK}>
      <rect x={x} y={y} width={w} height={h} rx={Math.min(8, h / 5)} />
      <path d={`M${mid} ${y + h}V${y + h + 8}M${mid - w * 0.16} ${y + h + 8}H${mid + w * 0.16}`} />
    </g>
  );
}

/* Items -------------------------------------------------------------------- */

/* 1. Stain a whole brain evenly: a brain in a jar of stain, and the stain
   reaching inward, ring by ring, to the middle. */
function Stain() {
  return (
    <Frame>
      <path d="M16 112H264" {...FAINT} />
      {/* The bottle the stain came from. */}
      <path
        d="M40 60V50H56V60Q66 62 66 72V106Q66 112 60 112H36Q30 112 30 106V72Q30 62 40 60Z"
        {...INK}
      />
      <path d="M38 46H58" {...INK} />
      <path d="M31 84H65" {...FAINT} />
      <rect x={31} y={84} width={34} height={27} rx={4} fill="var(--cn-text)" fillOpacity={0.08} />
      {/* The jar. */}
      <rect x={104} y={26} width={140} height={86} rx={12} {...INK} />
      <rect x={118} y={14} width={112} height={12} rx={4} {...INK} />
      <path
        className="cn-pic-drift"
        d="M112 40Q124 36 136 40T160 40T184 40T208 40T232 40"
        {...FAINT}
      />
      <Brain x={124} y={46} scale={0.98}>
        <g {...ACCENT} vectorEffect="non-scaling-stroke">
          <ellipse className="cn-pic-blink" style={turn(0)} cx={44} cy={24} rx={31} ry={15} />
          <ellipse className="cn-pic-blink" style={turn(1)} cx={44} cy={24} rx={20} ry={9.5} />
          <g className="cn-pic-blink" style={turn(2)}>
            <Glow x={44} y={24} r={12} />
            <ellipse cx={44} cy={24} rx={8.5} ry={4} />
          </g>
        </g>
      </Brain>
    </Frame>
  );
}

/* 2. Cut it without losing a slice: a block against a knife, the slices
   leaving it one after another in a ribbon, wound onto a reel in order. */
function Cut() {
  const slices = [0, 1, 2, 3, 4, 5];
  return (
    <Frame>
      <path d="M16 108H264" {...FAINT} />
      {/* The block, with the brain's cut face, on its arm. */}
      <path d="M8 62H22" {...INK} />
      <rect x={22} y={30} width={40} height={64} rx={5} {...INK} />
      <path d="M30 62C30 46 54 46 54 62C54 78 30 78 30 62ZM42 50V74" {...FAINT} />
      {/* The knife, its edge at the block's face. */}
      <path d="M64 60H90L98 104H74Z" {...INK} />
      <path d="M64 60L74 104" {...FAINT} />
      {/* The ribbon of slices, each in its place. */}
      <path d="M92 58H206" {...FAINT} strokeDasharray="2 5" />
      {slices.map((k) => (
        <rect
          key={k}
          x={112 + k * 16}
          y={51}
          width={12}
          height={7}
          rx={1.5}
          {...INK}
          fill="var(--cn-text)"
          fillOpacity={0.08}
        />
      ))}
      <g className="cn-pic-slide" style={travel(-22, 0)}>
        <Glow x={102} y={54.5} r={12} />
        <rect
          x={96}
          y={51}
          width={12}
          height={7}
          rx={1.5}
          {...ACCENT}
          fill="var(--cn-accent)"
          fillOpacity={0.35}
        />
      </g>
      {/* The reel that takes them up. */}
      <circle cx={236} cy={66} r={24} {...INK} />
      <circle cx={236} cy={66} r={16} {...FAINT} />
      <circle cx={236} cy={66} r={5} {...INK} />
      <path d="M206 58Q222 44 236 42" {...INK} />
      <path d="M236 90V108M220 108H252" {...INK} />
    </Frame>
  );
}

/* 3. Photograph every slice: an electron microscope over a slice, and its
   screen filling tile by tile. */
function Photograph() {
  const tile = (c: number, r: number) => ({ x: 137 + c * 20, y: 26 + r * 17 });
  const done: [number, number][] = [];
  for (let r = 0; r < 2; r++) for (let c = 0; c < 6; c++) done.push([c, r]);
  done.push([0, 2], [1, 2]);
  const next: [number, number][] = [
    [2, 2],
    [3, 2],
    [4, 2],
  ];
  const waiting: [number, number][] = [[5, 2]];
  for (let c = 0; c < 6; c++) waiting.push([c, 3]);
  return (
    <Frame>
      <path d="M16 112H264" {...FAINT} />
      {/* The microscope: its column, the chamber the slice sits in, its feet. */}
      <path d="M48 16V10H68V16" {...INK} />
      <rect x={44} y={16} width={28} height={56} rx={6} {...INK} />
      <path d="M44 30H72M44 44H72M44 58H72" {...FAINT} />
      <rect x={28} y={72} width={60} height={30} rx={6} {...INK} />
      <path d="M38 94H78" {...FAINT} />
      <rect x={51} y={89} width={14} height={5} rx={1.5} {...INK} />
      <path d="M34 102V112M82 102V112" {...INK} />
      <path className="cn-pic-draw" pathLength={1} d="M58 20V88" {...ACCENT} strokeWidth={1.8} />
      <path d="M88 88C104 88 108 60 128 60" {...FAINT} strokeDasharray="2 5" />
      {/* The picture, tile by tile. */}
      <Screen x={128} y={17} w={130} h={78} />
      {done.map(([c, r]) => (
        <rect
          key={`${c}-${r}`}
          {...tile(c, r)}
          width={17}
          height={14}
          rx={2}
          fill="var(--cn-text)"
          fillOpacity={0.16}
        />
      ))}
      {waiting.map(([c, r]) => (
        <rect key={`${c}-${r}`} {...tile(c, r)} width={17} height={14} rx={2} {...FAINT} />
      ))}
      {next.map(([c, r], i) => (
        <rect
          key={`${c}-${r}`}
          className="cn-pic-blink"
          style={turn(i)}
          {...tile(c, r)}
          width={17}
          height={14}
          rx={2}
          fill="var(--cn-accent)"
        />
      ))}
    </Frame>
  );
}

/* 4. Trace every cell by machine: three slices stacked, the same cell found
   on each and joined into one wire, in a colour of its own. */
function Trace() {
  const sheet = (y: number) => `M58 ${y}H206L232 ${y + 20}H84Z`;
  const others: [number, number][] = [
    [92, 24],
    [206, 30],
    [100, 56],
    [198, 62],
    [140, 94],
    [204, 92],
  ];
  return (
    <Frame>
      {/* The machine. */}
      <rect x={14} y={48} width={26} height={26} rx={5} {...INK} />
      <rect x={21} y={55} width={12} height={12} rx={2} {...FAINT} />
      <path
        d="M20 48V43M27 48V43M34 48V43M20 79V74M27 79V74M34 79V74M14 55H9M14 61H9M14 67H9"
        {...FAINT}
      />
      <path d="M40 61H62" {...FAINT} strokeDasharray="2 5" />
      {/* Three slices, one over the other. */}
      <path d={sheet(82)} {...INK} />
      <path d={sheet(50)} {...INK} />
      <path d={sheet(18)} {...INK} />
      {others.map(([x, y]) => (
        <ellipse key={`${x}-${y}`} cx={x} cy={y} rx={6} ry={3} {...FAINT} />
      ))}
      {/* A second cell, already followed. */}
      <path d="M172 92C168 80 160 72 164 60C166 48 176 40 180 28" {...SECOND} />
      {[
        [172, 92],
        [164, 60],
        [180, 28],
      ].map(([x, y]) => (
        <ellipse
          key={`${x}-${y}`}
          cx={x}
          cy={y}
          rx={6}
          ry={3}
          {...SECOND}
          fill="var(--cn-ink-2)"
          fillOpacity={0.25}
        />
      ))}
      {/* The cell being followed now, and where it branches. */}
      <path
        className="cn-pic-draw"
        pathLength={1}
        d="M116 92C120 80 130 72 126 60C122 48 116 40 120 27"
        {...ACCENT}
        strokeWidth={1.8}
      />
      <path
        className="cn-pic-draw"
        style={turn(2)}
        pathLength={1}
        d="M126 60C136 52 148 38 152 26"
        {...ACCENT}
        strokeWidth={1.8}
      />
      {[
        [116, 92],
        [126, 60],
        [120, 27],
        [152, 26],
      ].map(([x, y], i) => (
        <ellipse
          key={`${x}-${y}`}
          className="cn-pic-blink"
          style={turn(i)}
          cx={x}
          cy={y}
          rx={6}
          ry={3}
          {...ACCENT}
          fill="var(--cn-accent)"
          fillOpacity={0.3}
        />
      ))}
    </Frame>
  );
}

/* 5. Find every connection: one cell's axon ends on another cell's
   dendrite; the signal runs along it, and the meeting point lights. */
function Connection() {
  return (
    <Frame>
      {/* The cell that sends. */}
      <circle cx={56} cy={64} r={10} {...INK} />
      <path
        d="M48 58L34 46M34 46L22 46M34 46L30 32M48 70L32 80M32 80L20 76M32 80L28 94M58 54L60 38M60 38L50 28M60 38L72 30"
        {...INK}
      />
      <path d="M66 65C96 70 112 52 142 58" {...INK} />
      <circle cx={146} cy={59} r={4} {...INK} />
      {/* The cell that receives. */}
      <circle cx={218} cy={66} r={11} {...INK} />
      <path
        d="M207 63L178 60M178 60L160 59M178 60L170 44M212 76L192 90M192 90L176 90M192 90L188 104M222 55L228 38M228 38L218 28M228 38L240 30"
        {...INK}
      />
      <path d="M229 68C242 70 252 78 266 76" {...FAINT} />
      {/* The signal, on its way. */}
      {[
        [84, 66],
        [106, 60],
        [128, 56],
      ].map(([x, y], i) => (
        <circle
          key={x}
          className="cn-pic-blink"
          style={turn(i)}
          cx={x}
          cy={y}
          r={2.6}
          fill="var(--cn-accent)"
        />
      ))}
      {/* Where they meet. */}
      <g className="cn-pic-pulse" style={turn(4)}>
        <Glow x={153} y={59} r={16} />
        <circle cx={153} cy={59} r={3.6} fill="var(--cn-accent)" />
      </g>
    </Frame>
  );
}

/* 6. Check the machine's work: a person at a screen, and the place where
   two wires were wrongly joined, found and marked. */
function Check() {
  return (
    <Frame>
      <path d="M12 108H268" {...FAINT} />
      {/* The person, from behind. */}
      <circle cx={52} cy={46} r={11} {...INK} />
      <path d="M28 108Q28 68 52 68Q76 68 76 108" {...INK} />
      <path d="M72 88Q88 86 98 96" {...INK} />
      <Screen x={110} y={14} w={150} h={80} />
      {/* One wire, and another the machine joined to it by mistake. */}
      <path d="M122 36C148 34 170 48 196 46S236 34 250 38" {...INK} />
      <path d="M122 78C146 78 164 68 180 50" {...SECOND} />
      <path d="M190 62C206 70 228 78 250 76" {...SECOND} />
      <g className="cn-pic-pulse">
        <Glow x={181} y={49} r={18} />
        <circle cx={181} cy={49} r={9} {...ACCENT} strokeWidth={1.8} />
      </g>
      <path d="M194 62V78L198.5 73.5L202 81L205 79.6L201.5 72.4H207.5Z" fill="var(--cn-accent)" />
    </Frame>
  );
}

/* 7. Open the map to everyone: the traced brain in the middle, and the same
   map on every screen around it. */
function Open() {
  const screens: [number, number][] = [
    [14, 12],
    [14, 76],
    [222, 12],
    [222, 76],
  ];
  return (
    <Frame>
      <path
        d="M58 26L100 48M58 90L100 76M222 26L184 48M222 90L186 78"
        {...FAINT}
        strokeDasharray="2 5"
      />
      <Brain x={94} y={34} scale={0.94}>
        <g className="cn-pic-pulse" {...ACCENT} vectorEffect="non-scaling-stroke">
          <path d="M14 34C24 20 36 14 50 14S70 20 74 26" />
          <path d="M24 38C34 30 44 34 54 28S66 30 70 38" />
          <path d="M40 20C42 28 38 32 42 40M60 18C58 28 66 34 80 30C86 28 88 34 88 52" />
          <circle cx={50} cy={14} r={2.2} fill="var(--cn-accent)" />
          <circle cx={54} cy={28} r={2.2} fill="var(--cn-accent)" />
          <circle cx={24} cy={38} r={2.2} fill="var(--cn-accent)" />
        </g>
      </Brain>
      {screens.map(([x, y], i) => (
        <g key={`${x}-${y}`}>
          <Screen x={x} y={y} w={44} h={28} />
          <path
            className="cn-pic-blink"
            style={turn(i)}
            d={`M${x + 8} ${y + 17}C${x + 14} ${y + 7} ${x + 22} ${y + 21} ${x + 28} ${y + 11}S${x + 34} ${y + 15} ${x + 37} ${y + 9}`}
            {...ACCENT}
          />
        </g>
      ))}
    </Frame>
  );
}

/** The picture for item `n` of the list. */
export function ItemPicture({ n }: { n: number }) {
  switch (n) {
    case 1:
      return <Stain />;
    case 2:
      return <Cut />;
    case 3:
      return <Photograph />;
    case 4:
      return <Trace />;
    case 5:
      return <Connection />;
    case 6:
      return <Check />;
    default:
      return <Open />;
  }
}

/* Ideas -------------------------------------------------------------------- */

const SHAPE = { fill: 'var(--cn-text)', fillOpacity: 0.2 } as const;
const EDGE = { ...INK, strokeWidth: 1.8, strokeOpacity: 0.8 } as const;

/* A roundworm, and the nerve cord that runs its length with a ring near the head. */
function Worm() {
  const body = 'M9 48C17 32 25 54 33 40S47 22 56 14';
  return (
    <>
      <path
        d={body}
        fill="none"
        stroke="var(--cn-text)"
        strokeOpacity={0.26}
        strokeWidth={11}
        strokeLinecap="round"
      />
      <path className="cn-pic-draw" pathLength={1} d={body} {...ACCENT} strokeWidth={2} />
      <circle cx={51.5} cy={18.5} r={3.6} {...ACCENT} strokeWidth={2} />
    </>
  );
}

/* A fruit fly from above: eyes, thorax, striped abdomen, wings; its brain between the eyes. */
function Fly() {
  return (
    <>
      <ellipse
        cx={17}
        cy={41}
        rx={6.5}
        ry={17}
        transform="rotate(24 17 41)"
        {...SHAPE}
        fillOpacity={0.1}
      />
      <ellipse
        cx={47}
        cy={41}
        rx={6.5}
        ry={17}
        transform="rotate(-24 47 41)"
        {...SHAPE}
        fillOpacity={0.1}
      />
      <ellipse
        cx={17}
        cy={41}
        rx={6.5}
        ry={17}
        transform="rotate(24 17 41)"
        {...EDGE}
        strokeOpacity={0.5}
      />
      <ellipse
        cx={47}
        cy={41}
        rx={6.5}
        ry={17}
        transform="rotate(-24 47 41)"
        {...EDGE}
        strokeOpacity={0.5}
      />
      <ellipse cx={32} cy={46} rx={7} ry={12} {...SHAPE} />
      <path
        d="M26 42H38M25.5 47H38.5M26.5 52H37.5"
        {...EDGE}
        strokeOpacity={0.5}
        strokeWidth={1.4}
      />
      <ellipse cx={32} cy={29} rx={8.5} ry={8} {...SHAPE} fillOpacity={0.34} />
      <ellipse cx={32} cy={15} rx={9} ry={6.5} {...SHAPE} />
      <circle cx={24} cy={14.5} r={4.6} fill="var(--cn-ink-2)" fillOpacity={0.7} />
      <circle cx={40} cy={14.5} r={4.6} fill="var(--cn-ink-2)" fillOpacity={0.7} />
      <g className="cn-pic-pulse">
        <circle cx={29.6} cy={15} r={2.7} fill="var(--cn-accent)" />
        <circle cx={34.4} cy={15} r={2.7} fill="var(--cn-accent)" />
      </g>
    </>
  );
}

/* A small cube of cortex, with a few of its wires traced through it. */
function Cube() {
  return (
    <>
      <path d="M32 9L53 20L32 31L11 20Z" {...SHAPE} fillOpacity={0.3} />
      <path d="M11 20L32 31V55L11 44Z" fill="var(--cn-ink-2)" fillOpacity={0.24} />
      <path d="M53 20L32 31V55L53 44Z" {...SHAPE} fillOpacity={0.1} />
      <path
        d="M32 9L53 20V44L32 55L11 44V20ZM11 20L32 31L53 20M32 31V55"
        {...EDGE}
        strokeOpacity={0.6}
      />
      <path
        className="cn-pic-draw"
        pathLength={1}
        d="M15 41C21 32 26 43 31 36S41 27 49 24"
        {...ACCENT}
        strokeWidth={2}
      />
      <path
        className="cn-pic-draw"
        style={turn(2)}
        pathLength={1}
        d="M31 36C33 42 37 44 39 49"
        {...ACCENT}
        strokeWidth={2}
      />
      <circle cx={31} cy={36} r={2.6} fill="var(--cn-accent)" />
    </>
  );
}

/* The shrew's outline, nose to the left. */
const SHREW =
  'M2 43C8 39 14 35 22 31C28 24 37 20 45 22C54 24 59 31 58 40C58 46 55 48 51 48L22 48C15 48 8 46 2 43Z';

/* The Etruscan shrew: a long pointed snout, a small ear and eye, a short body, a thin tail; its brain lit. */
function Shrew() {
  return (
    <>
      <path d="M57 42C61 44 63 49 62 55" {...EDGE} strokeOpacity={0.55} />
      <path d="M9 39L4 34M8 45L4 50" {...EDGE} strokeOpacity={0.4} strokeWidth={1.2} />
      <path d={SHREW} {...SHAPE} fillOpacity={0.24} />
      <path d={SHREW} {...EDGE} strokeOpacity={0.6} />
      <path d="M24 48V52M29 48V52M45 48V52M50 48V52" {...EDGE} strokeOpacity={0.6} />
      <circle cx={27.5} cy={28.5} r={3.8} fill="var(--cn-ground)" />
      <circle cx={27.5} cy={28.5} r={3.8} {...SHAPE} fillOpacity={0.3} />
      <circle cx={27.5} cy={28.5} r={3.8} {...EDGE} strokeOpacity={0.6} />
      <circle cx={15.5} cy={37.5} r={1.3} fill="var(--cn-text)" fillOpacity={0.85} />
      <ellipse
        className="cn-pic-pulse"
        cx={24.5}
        cy={36}
        rx={5.2}
        ry={3.3}
        transform="rotate(-16 24.5 36)"
        fill="var(--cn-accent)"
      />
    </>
  );
}

/**
 * The icon for one idea in the row, by the idea's id. It sits inside a row
 * item whose `--n` is its place in the row, which the loops add to their
 * delay, so the icons play from left to right.
 */
export function IdeaIcon({ id }: { id: string }) {
  const pictures: Record<string, ReactNode> = {
    worm: <Worm />,
    fly: <Fly />,
    cube: <Cube />,
    shrew: <Shrew />,
  };
  return (
    <svg viewBox="0 0 64 64" aria-hidden className="h-[76px] w-[76px] shrink-0">
      {pictures[id] ?? null}
    </svg>
  );
}

/* The timeline ------------------------------------------------------------- */

const LINE = { ...INK, strokeWidth: 1.6 } as const;
const MARK = { ...LINE, stroke: 'var(--cn-mark)', strokeOpacity: 1, strokeWidth: 2.2 } as const;

/** A sheet of paper with a few lines on it, for the timeline's first three pictures. */
const Sheet = () => (
  <>
    <path d="M12 12H38Q41 12 41 15V49Q41 52 38 52H12Q9 52 9 49V15Q9 12 12 12Z" {...LINE} />
    <path d="M16 22H34M16 29H34M16 36H27" {...LINE} strokeOpacity={0.34} />
  </>
);

/**
 * The picture for step `step` (0 to 3) of the timeline: a proposal sent,
 * read by others, chosen, and the map begun. The mark colour lights on each
 * in turn along the track.
 */
export function TimelineIcon({ step, className }: { step: number; className?: string }) {
  const lit = { className: 'cn-pic-blink', style: turn(step) };
  const pictures = [
    // Sent: a sheet, and an arrow up and out.
    <g key="sent">
      <Sheet />
      <path {...lit} d="M53 40V14M46 21L53 14L60 21" {...MARK} />
    </g>,
    // Reviewed: the sheet under a reader's lens.
    <g key="reviewed">
      <Sheet />
      <g {...lit}>
        <circle cx={43} cy={40} r={10} {...MARK} fill="var(--cn-ground)" />
        <path d="M50.5 47.5L58 55" {...MARK} />
      </g>
    </g>,
    // Decided: the sheet, ticked.
    <g key="decided">
      <Sheet />
      <g {...lit}>
        <circle cx={46} cy={44} r={11} {...MARK} fill="var(--cn-ground)" />
        <path d="M41 44L45 48L52 40" {...MARK} />
      </g>
    </g>,
    // Begun: the brain, its first wire traced.
    <g key="begun">
      <g transform="translate(5 14) scale(0.56)">
        <path
          d="M4 36C1 32 3 26 9 25C12 12 30 3 52 4C66 5 75 12 77 20C84 16 96 20 96 30C96 38 91 42 85 42C87 48 90 54 92 60L82 60C79 52 73 46 65 44C48 46 28 44 16 40C11 40 7 39 4 36Z"
          {...LINE}
          vectorEffect="non-scaling-stroke"
        />
        <path
          d="M77 20C76 28 73 36 68 43"
          {...LINE}
          strokeOpacity={0.34}
          vectorEffect="non-scaling-stroke"
        />
        <g {...lit}>
          <path
            d="M16 32C26 18 40 14 52 16S68 24 72 30C78 36 84 34 86 52"
            {...MARK}
            vectorEffect="non-scaling-stroke"
          />
          <circle cx={52} cy={16} r={4} fill="var(--cn-mark)" />
        </g>
      </g>
    </g>,
  ];
  return (
    <svg viewBox="0 0 64 64" aria-hidden className={cn('block', className)}>
      {pictures[step] ?? pictures[pictures.length - 1]}
    </svg>
  );
}
