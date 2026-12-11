import type { CSSProperties, ReactNode } from 'react';
import { cn } from '@/utils/styles';

/**
 * The page's small pictures: one for each idea in the row (`IdeaIcon`), one
 * for each item in the list (`ItemPicture`) and one for each step of the
 * timeline (`TimelineIcon`). Every item gets its own; none is shared, and
 * none is a stock icon.
 *
 * They are drawn in the page's own colours: the text colour for the line,
 * the accent for the one part the item is about. Each is drawn complete;
 * where motion is welcome it runs one slow loop (`gx-pic-*` in
 * generics.css). They are pictures of the idea, not of any result, and they
 * carry no words: the text beside each says what it is, so they are hidden
 * from assistive technology.
 *
 * On this page emerald is on what a trial would hope to show (the bone
 * mended, the years added, the smaller dose). In the row, each icon is a
 * picture of its idea's name; in the list, each picture is one idea, acted
 * out.
 */

export const INK = {
  fill: 'none',
  stroke: 'var(--gx-text)',
  strokeOpacity: 0.62,
  strokeWidth: 1.4,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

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
 * What the pictures share: the soft glow, the sugar cube one of them
 * stacks, and the shapes a few of them are cut to. `page.tsx` mounts it
 * once, above every section; each picture refers to them by id.
 */
export function PictureDefs() {
  return (
    <svg aria-hidden width={0} height={0} className="absolute">
      <defs>
        <radialGradient id="gx-glow">
          <stop offset="0" stopColor="var(--gx-accent)" stopOpacity="0.55" />
          <stop offset="1" stopColor="var(--gx-accent)" stopOpacity="0" />
        </radialGradient>
        {/* One sugar cube, seen from the front and a little above; its near
            bottom left corner is at the origin. */}
        <g id="gx-cube" stroke={EDGE} strokeWidth={1.5} strokeLinejoin="round">
          <path d="M0 -16L5 -21H21L16 -16Z" fill={WHITE} />
          <path
            d="M16 -16L21 -21V-5L16 0Z"
            fill="color-mix(in srgb, var(--gx-text) 20%, var(--gx-sheet))"
          />
          <rect
            y={-16}
            width={16}
            height={16}
            rx={1.6}
            fill="color-mix(in srgb, var(--gx-text) 5%, var(--gx-sheet))"
          />
        </g>
        {/* The two bulbs of the hourglass, the measuring cup and the
            meter's screen: what is drawn inside each is cut to it. */}
        <clipPath id="gx-glass-top">
          <path d="M119 17H161C161 40 146 50 144 58.5H136C134 50 119 40 119 17Z" />
        </clipPath>
        <clipPath id="gx-glass-bottom">
          <path d="M136 58.5H144C146 67 161 77 161 100H119C119 77 134 67 136 58.5Z" />
        </clipPath>
        <clipPath id="gx-cup">
          <path d="M146 52L155 102Q156 107 161 107H195Q200 107 201 102L210 52Z" />
        </clipPath>
        <clipPath id="gx-screen">
          <rect x={109} y={28} width={102} height={60} rx={6} />
        </clipPath>
      </defs>
    </svg>
  );
}

const Glow = ({ x, y, r }: { x: number; y: number; r: number }) => (
  <circle cx={x} cy={y} r={r} fill="url(#gx-glow)" />
);

/* Items -------------------------------------------------------------------- */

/* The list's pictures are one idea each, acted out: a bone that breaks and
   mends, a mouse beside far too much sugar. Each is one object or one small
   scene, large in its frame, in a bold outline with flat fills and a soft
   shadow on the floor. Each is drawn in the state that tells its idea (the
   bone mended, the person happy); where motion is welcome its loop starts
   from how things were before and comes to that. */
const EDGE = 'color-mix(in srgb, var(--gx-text) 88%, var(--gx-ground-2))';
const OUT = {
  fill: 'none',
  stroke: EDGE,
  strokeWidth: 2.4,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;
/** A lighter line, for a crease, a strand or a seam inside a shape. */
const FINE = { ...OUT, strokeWidth: 1.5, strokeOpacity: 0.45 } as const;
const WHITE = 'var(--gx-sheet)';
const CREAM = 'color-mix(in srgb, var(--gx-ink-2) 20%, var(--gx-sheet))';
const TAN = 'color-mix(in srgb, var(--gx-ink-2) 50%, var(--gx-sheet))';
const GOLD = 'var(--gx-ink-2)';
const GREEN = 'var(--gx-accent)';
const GREY = 'color-mix(in srgb, var(--gx-text) 16%, var(--gx-sheet))';
const SLATE = 'color-mix(in srgb, var(--gx-text) 62%, var(--gx-sheet))';
const SHADE = 'rgb(var(--gx-text-rgb) / 0.1)';
/** The two colours the page's inks cannot make: the breast-cancer ribbon's pink (and a mouse's ear), and a drop of blood. */
const PINK = '#e2819f';
const BLUSH = 'color-mix(in srgb, #e2819f 45%, var(--gx-sheet))';
const BLOOD = '#d5584c';

/** The soft shadow a picture's object stands on. */
const Floor = ({ x, w, y = 108 }: { x: number; w: number; y?: number }) => (
  <ellipse cx={x} cy={y} rx={w / 2} ry={4} fill="rgb(var(--gx-text-rgb) / 0.11)" />
);

/**
 * A part that acts: its loop starts from how it was before (`from`, a CSS
 * transform) and comes to where it is drawn. `at` is the point it turns
 * about, in the drawing's units.
 */
const act = (from: string, at?: [number, number]) => ({
  className: 'gx-pic-act',
  style: {
    '--from': from,
    ...(at ? { transformOrigin: `${at[0]}px ${at[1]}px` } : {}),
  } as CSSProperties,
});
/** Shown only before the change (never in the still), and only after it. */
const BEFORE = { className: 'gx-pic-before', opacity: 0 } as const;
const AFTER = { className: 'gx-pic-after' } as const;

/** A thick line with the outline round it: a limb, a stem, a handle. */
const Limb = ({ d, fill, w = 5 }: { d: string; fill: string; w?: number }) => (
  <>
    <path d={d} {...OUT} strokeWidth={w + 4.4} />
    <path d={d} {...OUT} stroke={fill} strokeWidth={w} />
  </>
);

/**
 * A mouse sitting up, facing right, its feet at the origin and about 85
 * tall. `look` tips its head (negative lifts the nose), `line` is its
 * outline's width in its own units (heavier for a mouse drawn small), and
 * `children` are drawn over it.
 */
function Mouse({
  fur,
  look = 0,
  line = 2.4,
  headProps,
  children,
}: {
  fur: string;
  look?: number;
  line?: number;
  headProps?: ReturnType<typeof act>;
  children?: ReactNode;
}) {
  const o = { ...OUT, strokeWidth: line };
  return (
    <g>
      <path d="M-16 -5C-32 -3 -42 -13 -36 -25" {...o} strokeWidth={line * 2.6} />
      <path d="M-16 -5C-32 -3 -42 -13 -36 -25" {...o} stroke={BLUSH} strokeWidth={line} />
      <path
        d="M-18 -1C-28 -9 -26 -35 -12 -43C-2 -49 12 -47 16 -35C22 -21 20 -5 10 -1Z"
        {...o}
        fill={fur}
      />
      <ellipse cx={3} cy={-17} rx={8.5} ry={12} fill={WHITE} fillOpacity={0.7} />
      <ellipse cx={-10} cy={0} rx={7} ry={3.2} {...o} strokeWidth={line * 0.84} fill={BLUSH} />
      <ellipse cx={10} cy={0} rx={7} ry={3.2} {...o} strokeWidth={line * 0.84} fill={BLUSH} />
      <g transform={`rotate(${look} 4 -45)`}>
        <g {...headProps}>
          <circle cx={-4} cy={-73} r={11} {...o} fill={fur} />
          <circle cx={-4} cy={-73} r={6} fill={BLUSH} />
          <path
            d="M-12 -55C-14 -69 -2 -77 10 -75C18 -74 24 -69 30 -63C36 -59 40 -55 40 -52C40 -49 37 -48 34 -48C28 -45 18 -41 6 -43C-4 -43 -11 -47 -12 -55Z"
            {...o}
            fill={fur}
          />
          <path d="M33 -56L46 -61M34 -52L47 -52" {...FINE} strokeWidth={line * 0.62} />
          <circle cx={40} cy={-53} r={3} {...o} strokeWidth={line * 0.66} fill={PINK} />
          <circle cx={18} cy={-61} r={2.3 + (line - 2.4) * 0.25} fill="var(--gx-text)" />
        </g>
      </g>
      {children}
    </g>
  );
}

/* 1. Rapamycin: an hourglass. Its sand runs down; then, in the accent, it
   runs back up. */
const GLASS =
  'M119 17H161C161 40 146 50 144 58.5C146 67 161 77 161 100H119C119 77 134 67 136 58.5C134 50 119 40 119 17Z';
/** A shape as it is at the start of the fall (`a`) and at the end of it (`b`); it is drawn as it is once the sand is back up. */
const tide = (a: string, b: string, at?: [number, number]) => ({
  className: 'gx-pic-tide',
  style: {
    '--a': a,
    '--b': b,
    ...(at ? { transformOrigin: `${at[0]}px ${at[1]}px` } : {}),
  } as CSSProperties,
});
/** Shown while the sand falls (never in the still), and while it rises. */
const FALLING = { className: 'gx-pic-tide-old', opacity: 0 } as const;
const RISING = { className: 'gx-pic-tide-new' } as const;
function Rapamycin() {
  const pile = 'M117 101.4C128 99 135 92 140 88C145 92 152 99 163 101.4Z';
  return (
    <Frame>
      <Floor x={140} w={96} y={111} />
      <g {...RISING}>
        <g className="gx-pic-pulse">
          <Glow x={140} y={40} r={44} />
        </g>
      </g>
      <Limb d="M111 17V100" fill={TAN} w={3.4} />
      <Limb d="M169 17V100" fill={TAN} w={3.4} />
      <path d={GLASS} fill={WHITE} fillOpacity={0.62} />
      {/* The sand above: its level falls, then climbs. */}
      <g clipPath="url(#gx-glass-top)">
        <g {...tide('translateY(3px)', 'translateY(23px)')}>
          <rect x={115} y={26} width={50} height={60} fill={GREEN} />
          <rect {...FALLING} x={115} y={26} width={50} height={60} fill={TAN} />
          <path d="M115 26H165" {...OUT} strokeWidth={1.8} />
        </g>
      </g>
      {/* The sand below: its heap grows, then shrinks. */}
      <g clipPath="url(#gx-glass-bottom)">
        <g {...tide('scale(1.3)', 'scale(2.5)', [140, 101.4])}>
          <path d={pile} fill={GREEN} />
          <path {...FALLING} d={pile} fill={TAN} />
          <path
            d="M117 101.4C128 99 135 92 140 88C145 92 152 99 163 101.4"
            {...OUT}
            strokeWidth={1}
          />
        </g>
      </g>
      {/* The stream between them, down and then up. */}
      <g {...FALLING}>
        <path
          className="gx-pic-stream"
          d="M140 57V99"
          {...OUT}
          stroke={TAN}
          strokeWidth={3}
          strokeDasharray="3 4"
        />
      </g>
      <g {...RISING}>
        <path
          className="gx-pic-stream"
          d="M140 99V57"
          {...OUT}
          stroke={GREEN}
          strokeWidth={3}
          strokeDasharray="3 4"
        />
      </g>
      <path d={GLASS} {...OUT} />
      <path
        d="M125 24C125 34 130 42 135 47"
        {...OUT}
        stroke={WHITE}
        strokeOpacity={0.75}
        strokeWidth={2.6}
      />
      <rect x={104} y={8} width={72} height={10} rx={3.4} {...OUT} fill={TAN} />
      <rect x={104} y={99} width={72} height={10} rx={3.4} {...OUT} fill={TAN} />
      <path d="M140 104H174.8V105.6Q174.8 107.8 172.6 107.8H140Z" fill={SHADE} />
      <g {...RISING}>
        <path d="M190 30l2.6 7.4 7.4 2.6-7.4 2.6-2.6 7.4-2.6-7.4-7.4-2.6 7.4-2.6z" fill={GREEN} />
        <path d="M92 52l1.8 5.2 5.2 1.8-5.2 1.8-1.8 5.2-1.8-5.2-5.2-1.8 5.2-1.8z" fill={GREEN} />
      </g>
    </Frame>
  );
}

/* 2. Metformin: a birthday cake with far too many candles. The ones in the
   accent, the last squeezed into its side, are the years a trial asks about. */
function Metformin() {
  const back = Array.from({ length: 8 }, (_, i) => 87 + i * 15.2);
  const front = Array.from({ length: 9 }, (_, i) => 79.5 + i * 15.2);
  // The icing's lower edge: scallops hung from the front of the cake's top.
  const top = (x: number) => 58 + 12 * Math.sqrt(Math.max(0, 1 - ((x - 140) / 80) ** 2));
  let icing = `M60 58`;
  for (let k = 0; k < 8; k += 1) {
    const x0 = 60 + k * 20;
    const drop = k % 2 ? 9 : 15;
    icing += `C${x0 + 2} ${top(x0 + 4) + drop} ${x0 + 18} ${top(x0 + 16) + drop} ${x0 + 20} ${top(x0 + 20) + (k === 7 ? 0 : 4)}`;
  }
  const flame = (x: number, y: number) =>
    `M${x} ${y - 13}Q${x + 5.2} ${y - 6} ${x} ${y - 1}Q${x - 5.2} ${y - 6} ${x} ${y - 13}Z`;
  // `order` is an added candle's turn to appear; the rest have none.
  const candle = (x: number, y: number, i: number, order = -1, tilt = 0) => {
    const h = 25;
    const extra = order >= 0;
    const parts = (
      <g transform={tilt ? `rotate(${tilt} ${x} ${y})` : undefined}>
        <rect
          x={x - 2.9}
          y={y - h}
          width={5.8}
          height={h}
          rx={1.6}
          {...OUT}
          strokeWidth={1.8}
          fill={extra ? GREEN : WHITE}
        />
        <g transform={tilt ? `rotate(${-tilt} ${x} ${y - h})` : undefined}>
          <path className="gx-pic-flicker" style={turn(i)} d={flame(x, y - h)} fill={GOLD} />
        </g>
      </g>
    );
    return extra ? (
      <g
        key={`${x}-${y}`}
        className="gx-pic-pop"
        style={{ ...turn(order), transformOrigin: `${x}px ${y}px` }}
      >
        {parts}
      </g>
    ) : (
      <g key={`${x}-${y}`}>{parts}</g>
    );
  };
  return (
    <Frame>
      <ellipse cx={140} cy={105} rx={104} ry={6.5} {...OUT} fill={WHITE} />
      <path d="M60 58V92C60 109 220 109 220 92V58Z" {...OUT} fill={TAN} />
      <path d="M60 80C60 96 220 96 220 80" {...OUT} stroke={WHITE} strokeWidth={3} />
      <path d={`${icing}V58C220 42 60 42 60 58Z`} {...OUT} fill={WHITE} />
      <ellipse cx={140} cy={58} rx={80} ry={12} fill={WHITE} />
      <path d="M60 58C60 42 220 42 220 58" {...OUT} />
      {back.map((x, i) => candle(x, 54, i, i > 5 ? (i - 6) * 2 : -1))}
      {front.map((x, i) => candle(x, 63, i + 1, i > 5 ? Math.min(4, (i - 6) * 2 + 1) : -1))}
      {candle(223, 78, 5, 5, 58)}
      {candle(57, 80, 6, 6, -58)}
    </Frame>
  );
}

/* 3. Acarbose: a heap of sugar cubes, and the mouse it dwarfs. */
function Acarbose() {
  // The same heap on every render: each cube a little out of true.
  const off = (k: number) => {
    const s = Math.sin(k * 12.9898) * 43758.5453;
    return s - Math.floor(s) - 0.5;
  };
  const cubes: { x: number; y: number; tilt: number; key: number }[] = [];
  [12, 10, 8, 6, 4].forEach((n, row) => {
    for (let k = 0; k < n; k += 1) {
      const key = row * 20 + k;
      cubes.push({
        key,
        x: 112 - n * 8.7 + k * 17.4 + off(key) * 3,
        y: 106 - row * 16.3 + off(key + 7) * 1.4,
        tilt: off(key + 3) * 12,
      });
    }
  });
  const cube = (x: number, y: number, tilt: number, key?: number) => (
    <use key={key} href="#gx-cube" x={x} y={y} transform={`rotate(${tilt} ${x + 8} ${y - 8})`} />
  );
  return (
    <Frame>
      <Floor x={118} w={236} y={108} />
      <Floor x={262} w={32} />
      {cubes.map((c) => cube(c.x, c.y, c.tilt, c.key))}
      {cube(86, 24.6, -15)}
      {cube(122, 24.4, 19)}
      {cube(226, 106, 26)}
      {/* One more lands on top. */}
      <g {...act('translate(0px, -44px)')}>{cube(104, 23.8, 6)}</g>
      <g className="gx-pic-blink" style={turn(0)}>
        <path d="M196 22l2.4 6.8 6.8 2.4-6.8 2.4-2.4 6.8-2.4-6.8-6.8-2.4 6.8-2.4z" fill={GOLD} />
      </g>
      <g className="gx-pic-blink" style={turn(3)}>
        <path d="M40 30l1.8 5 5 1.8-5 1.8-1.8 5-1.8-5-5-1.8 5-1.8z" fill={GOLD} />
      </g>
      <g transform="translate(264 107.4) scale(-0.3 0.3)">
        <Mouse fur={TAN} look={-34} line={5.8} headProps={act('rotate(30deg)', [4, -45])} />
      </g>
    </Frame>
  );
}

/* 4. Zoledronate: a bone, broken in the middle, come together again. */
function Zoledronate() {
  const left =
    'M139 47H78C76 35 63 24 50 31C37 38 37 53 46 60C37 67 37 82 50 89C63 96 76 85 78 73H141L135.5 66.5L144.5 60L135 53.5Z';
  const right =
    'M139 47H202C204 35 217 24 230 31C243 38 243 53 234 60C243 67 243 82 230 89C217 96 204 85 202 73H141L135.5 66.5L144.5 60L135 53.5Z';
  return (
    <Frame>
      <Floor x={140} w={196} y={109} />
      <g {...AFTER}>
        <g className="gx-pic-pulse">
          <Glow x={140} y={60} r={34} />
        </g>
      </g>
      <g {...act('translate(-9px, 1px) rotate(8deg)', [50, 60])}>
        <path d={left} {...OUT} fill={WHITE} />
        <path d="M78 73H140.5L136 66.5H80C72 80 60 84 50 80C60 92 76 86 78 73Z" fill={SHADE} />
        <path d="M84 54H122" {...FINE} />
      </g>
      <g {...act('translate(9px, 1px) rotate(-8deg)', [230, 60])}>
        <path d={right} {...OUT} fill={WHITE} />
        <path
          d="M202 73H141L136 66.5H200C208 80 220 84 230 80C220 92 204 86 202 73Z"
          fill={SHADE}
        />
        <path d="M158 54H196" {...FINE} />
      </g>
      {/* The mend, in the accent, once the two halves meet. */}
      <path
        {...AFTER}
        d="M139 47L135 53.5L144.5 60L135.5 66.5L141 73"
        {...OUT}
        stroke={GREEN}
        strokeWidth={3.4}
      />
      {/* The snap. */}
      <path
        {...BEFORE}
        d="M140 30V19M126 33L119 24M154 33L161 24M140 92V102M127 89L121 97M153 89L159 97"
        {...OUT}
        stroke={GOLD}
      />
    </Frame>
  );
}

/* 5. Lithium: a head with one piece of its puzzle missing, and the piece
   going back in. */
const PIECE =
  'M118 36H128C129 35 129.5 33 128.5 31C125 26 128 20 132 20C136 20 139 26 135.5 31C134.5 33 135 35 136 36H146V45C147 46 149 46.5 151 45.5C156 42 162 45 162 49C162 53 156 56 151 52.5C149 51.5 147 52 146 53V64H118Z';
function Lithium() {
  return (
    <Frame>
      <Floor x={140} w={120} y={110} />
      <path
        d="M112 114V98C96 91 86 73 88 52C90 28 110 10 134 10C160 10 178 28 179 50C179 54 178 58 177 61L187 77C188 79 187 81 184 81L179 82L180 89C180 91 179 92 177 93L178 97C179 105 173 110 165 110L155 109V114Z"
        {...OUT}
        fill={CREAM}
      />
      <path d="M163 62Q167 58 171 62" {...OUT} strokeWidth={2} />
      {/* The seams of the pieces round it. */}
      <path
        d="M89 50C100 52 108 46 118 50M132 64C130 76 137 86 132 100M162 49C168 47 172 51 179 49M112 98C120 92 126 100 132 100"
        {...FINE}
      />
      {/* The gap the piece left. */}
      <path d={PIECE} {...OUT} fill="var(--gx-ground-2)" />
      <path d={PIECE} fill={SHADE} />
      <g {...AFTER}>
        <g className="gx-pic-pulse">
          <Glow x={136} y={46} r={34} />
        </g>
      </g>
      <g {...act('translate(62px, -8px) rotate(28deg)', [136, 46])}>
        <path d={PIECE} {...OUT} fill={GREEN} />
        <path
          d="M122 41H128M122 41V48"
          {...OUT}
          stroke={WHITE}
          strokeOpacity={0.55}
          strokeWidth={2}
        />
      </g>
    </Frame>
  );
}

/* 6. Ketamine: someone under a rain cloud; the cloud moves off, the sun
   comes out, and the frown turns to a smile. */
const CLOUD =
  'M30 38C18 38 15 25 25 21C23 9 39 3 48 12C55 1 75 2 79 15C91 13 99 23 92 31C96 38 88 40 81 38Z';
function Ketamine() {
  return (
    <Frame>
      {/* The sun. */}
      <g {...AFTER}>
        <g {...act('scale(0.4)', [236, 30])}>
          <path
            d="M236 3V9M236 51V57M209 30H215M257 30H263M216.9 10.9L221.2 15.2M250.8 44.8L255.1 49.1M255.1 10.9L250.8 15.2M221.2 44.8L216.9 49.1"
            {...OUT}
            stroke={GOLD}
            strokeWidth={2.8}
          />
          <circle cx={236} cy={30} r={14} {...OUT} fill={GOLD} />
        </g>
      </g>
      {/* Head and shoulders: bowed under the cloud, lifted once it has gone. */}
      <g {...act('translate(0px, 3px)')}>
        <path d="M97 113C97 93 116 86 140 86C164 86 183 93 183 113Z" {...OUT} fill={GREEN} />
        <path d="M130 76V88Q140 96 150 88V76Z" {...OUT} fill={CREAM} />
        <g {...act('translate(0px, 4px)')}>
          <circle cx={114.6} cy={57} r={5} {...OUT} fill={CREAM} />
          <circle cx={165.4} cy={57} r={5} {...OUT} fill={CREAM} />
          <circle cx={140} cy={54} r={25.5} {...OUT} fill={CREAM} />
          <path
            d="M114.6 50C113 21 167 21 165.4 50C158 38 149 34 140 34C131 34 122 38 114.6 50Z"
            {...OUT}
            fill={SLATE}
          />
          <g {...AFTER}>
            <circle cx={123.6} cy={63} r={5.2} fill={PINK} fillOpacity={0.5} />
            <circle cx={156.4} cy={63} r={5.2} fill={PINK} fillOpacity={0.5} />
            <path
              d="M126.4 54.6Q131.6 48 136.8 54.6M143.2 54.6Q148.4 48 153.6 54.6"
              {...OUT}
              strokeWidth={2.6}
            />
            <path d="M128.6 62.4Q140 77 151.4 62.4Z" {...OUT} fill={WHITE} />
          </g>
          <g {...BEFORE}>
            <path d="M125 49.6L135.6 46M155 49.6L144.4 46" {...OUT} strokeWidth={2.4} />
            <circle cx={131.2} cy={55.4} r={2.5} fill="var(--gx-text)" />
            <circle cx={148.8} cy={55.4} r={2.5} fill="var(--gx-text)" />
            <path d="M131 70.6Q140 63.4 149 70.6" {...OUT} strokeWidth={2.6} />
          </g>
        </g>
      </g>
      {/* Rain, while the cloud is overhead. */}
      <path
        {...BEFORE}
        d="M103 42L100 52M111 50L108 60M99 60L96 70M177 42L174 52M169 50L166 60M181 60L178 70"
        {...OUT}
        stroke={SLATE}
        strokeWidth={2.2}
      />
      <g {...act('translate(83px, -1px)')}>
        <path d={CLOUD} {...OUT} fill={WHITE} />
        <path {...BEFORE} d={CLOUD} {...OUT} fill={GREY} />
      </g>
    </Frame>
  );
}

/* 7. Ambroxol: a bottle of cough syrup and a measure of it. The measure
   shakes and its syrup slops about; then it stands still, the syrup level. */
const CUP = 'M146 52L155 102Q156 107 161 107H195Q200 107 201 102L210 52';
/** A part that shakes by `amp` degrees each way about `at`, then holds still. */
const shake = (amp: number, at: [number, number]) => ({
  className: 'gx-pic-tremble',
  style: { '--amp': `${amp}deg`, transformOrigin: `${at[0]}px ${at[1]}px` } as CSSProperties,
});
function Ambroxol() {
  return (
    <Frame>
      <Floor x={88} w={64} />
      <Floor x={178} w={84} />
      <rect x={77} y={12} width={22} height={13} rx={3} {...OUT} fill={WHITE} />
      <rect x={81.5} y={25} width={13} height={8} {...OUT} fill={TAN} />
      <path
        d="M68 45Q68 33 80 33H96Q108 33 108 45V97Q108 107 98 107H78Q68 107 68 97Z"
        {...OUT}
        fill={TAN}
      />
      <path
        d="M69.2 60H106.8V97Q106.8 105.8 98 105.8H78Q69.2 105.8 69.2 97Z"
        fill={GOLD}
        fillOpacity={0.5}
      />
      <path d="M75 41V53" {...OUT} stroke={WHITE} strokeOpacity={0.7} strokeWidth={3} />
      <rect x={74} y={66} width={28} height={27} rx={3.5} {...OUT} strokeWidth={1.8} fill={WHITE} />
      <path d="M88 73V86M81.5 79.5H94.5" {...OUT} stroke={GREEN} strokeWidth={3.4} />
      {/* What the shaking spilt. */}
      <path
        d="M226 101Q231.6 105.4 226 108.6Q220.4 105.4 226 101ZM130 104Q133.2 106.6 130 108.8Q126.8 106.6 130 104Z"
        fill={GREEN}
      />
      <path
        {...BEFORE}
        d="M160 36Q164.4 42 160 45.6Q155.6 42 160 36ZM198 30Q201.8 35.2 198 38.4Q194.2 35.2 198 30ZM180 22Q183.2 26.4 180 29Q176.8 26.4 180 22Z"
        fill={GREEN}
      />
      <path
        {...BEFORE}
        d="M134 60Q129 74 134 88M125 64Q122 74 125 84M222 60Q227 74 222 88M231 64Q234 74 231 84"
        {...OUT}
        stroke={GOLD}
        strokeWidth={2.2}
      />
      <g {...AFTER}>
        <g className="gx-pic-pulse">
          <Glow x={178} y={80} r={46} />
        </g>
      </g>
      <g {...shake(2.4, [178, 107])}>
        <path d={`${CUP}Z`} fill={WHITE} fillOpacity={0.6} />
        <g clipPath="url(#gx-cup)">
          <g {...shake(8, [178, 74])}>
            <rect x={120} y={72} width={116} height={60} fill={GREEN} />
            <path {...BEFORE} d="M120 73Q134 62 149 72T178 72T207 72T236 72V76H120Z" fill={GREEN} />
            <ellipse cx={178} cy={72} rx={30} ry={3.4} fill={WHITE} fillOpacity={0.3} />
          </g>
        </g>
        <path
          d="M159 62H167M160.6 71H168.6M162.2 80H170.2M163.8 89H171.8"
          {...OUT}
          strokeWidth={1.6}
          strokeOpacity={0.5}
        />
        <path d={CUP} {...OUT} />
        <ellipse cx={178} cy={52} rx={32} ry={4.6} {...OUT} fill={WHITE} fillOpacity={0.5} />
      </g>
    </Frame>
  );
}

/* 8. Verapamil: a drop of blood on a meter's strip, and on its screen a
   reading that swings wide, then keeps inside its band. */
function Verapamil() {
  return (
    <Frame>
      <Floor x={166} w={170} />
      {/* The strip, and the drop that lands on it. */}
      <rect x={52} y={54} width={52} height={14} rx={2.4} {...OUT} strokeWidth={2} fill={WHITE} />
      <path d="M88 57.6V64.4M94 57.6V64.4" {...OUT} stroke={GOLD} strokeWidth={2} />
      <g {...act('translate(-12px, -36px)')}>
        <path
          d="M64 48Q72.6 58.4 64 63.4Q55.4 58.4 64 48Z"
          {...OUT}
          strokeWidth={1.8}
          fill={BLOOD}
        />
        <path
          d="M61.4 56.6Q61.6 59.4 63.6 60.6"
          {...OUT}
          stroke={WHITE}
          strokeOpacity={0.6}
          strokeWidth={1.4}
        />
      </g>
      {/* The meter. */}
      <rect x={96} y={15} width={152} height={92} rx={15} {...OUT} fill={WHITE} />
      <path d="M97.2 82V92Q97.2 105.8 111 105.8H233Q246.8 105.8 246.8 92V82Z" fill={SHADE} />
      <rect
        x={108}
        y={27}
        width={104}
        height={62}
        rx={7}
        {...OUT}
        strokeWidth={2}
        fill="var(--gx-ground-2)"
      />
      <circle cx={230} cy={44} r={7.4} {...OUT} strokeWidth={2} fill={GREY} />
      <circle cx={230} cy={70} r={7.4} {...OUT} strokeWidth={2} fill={GREY} />
      {/* The band a reading should keep to. */}
      <rect x={109} y={48} width={102} height={20} fill={GREEN} fillOpacity={0.14} />
      <path
        d="M109 48H211M109 68H211"
        {...OUT}
        stroke={GREEN}
        strokeOpacity={0.5}
        strokeWidth={1.4}
        strokeDasharray="1 5"
      />
      <g clipPath="url(#gx-screen)">
        <path
          {...BEFORE}
          d="M112 58L121 34L131 84L141 32L151 82L161 36L171 80L181 38L191 76L200 44L208 60"
          {...OUT}
          stroke={GOLD}
          strokeWidth={3}
        />
        <g {...AFTER}>
          <path
            d="M112 59C122 53 130 63 142 58C154 53 162 62 174 57C186 52 196 61 208 56"
            {...OUT}
            stroke={GREEN}
            strokeWidth={3.6}
          />
        </g>
      </g>
    </Frame>
  );
}

/* 9. Terazosin: a pencil's line across a sheet, shaky where it starts and
   steady where it ends. */
function Terazosin() {
  return (
    <Frame>
      <rect x={18} y={20} width={244} height={90} rx={9} {...OUT} fill={WHITE} />
      <path
        d="M36 72L42 56L48 84L54 54L60 86L66.5 56L73 82L79.5 59L86 79L92.5 62L99 76L105.5 65L112 73L118 68L124 70.5"
        {...OUT}
        strokeWidth={2.8}
      />
      <path d="M124 70.5C144 67 166 72 198 69" {...OUT} stroke={GREEN} strokeWidth={3.6} />
      {/* What is not yet drawn: the sheet, drawn back as the pencil goes. */}
      <rect
        className="gx-pic-unroll"
        opacity={0}
        x={35}
        y={44}
        width={223}
        height={50}
        fill={WHITE}
      />
      <g className="gx-pic-write">
        <g className="gx-pic-shiver">
          <g transform="translate(198 69) rotate(-52)">
            <path d="M0 0L9 -3.4V3.4Z" {...OUT} strokeWidth={1.8} fill="var(--gx-text)" />
            <path d="M9 -3.4L21 -7V7L9 3.4Z" {...OUT} strokeWidth={2} fill={CREAM} />
            <path d="M21 -7H56V7H21Z" {...OUT} fill={GOLD} />
            <path d="M21 0H56" {...FINE} />
            <path d="M56 -7H64V7H56Z" {...OUT} strokeWidth={2} fill={GREY} />
            <path d="M64 -7H70Q74 -7 74 -3V3Q74 7 70 7H64Z" {...OUT} strokeWidth={2} fill={PINK} />
          </g>
        </g>
      </g>
    </Frame>
  );
}

/* 10. Pramipexole: a sunflower in its pot, drooped and grey, that stands
   back up and smiles. */
function Pramipexole() {
  const petals = Array.from({ length: 12 }, (_, i) => i * 30);
  const head = (fill: string) =>
    petals.map((a) => (
      <ellipse
        key={a}
        cx={140}
        cy={17.6}
        rx={6}
        ry={11}
        {...OUT}
        strokeWidth={1.8}
        fill={fill}
        transform={`rotate(${a} 140 34)`}
      />
    ));
  return (
    <Frame>
      <Floor x={140} w={100} />
      {/* Petals it shed while it was low. */}
      <ellipse
        cx={190}
        cy={104}
        rx={9}
        ry={4.4}
        {...OUT}
        strokeWidth={1.8}
        fill={GOLD}
        transform="rotate(-14 190 104)"
      />
      <ellipse
        cx={92}
        cy={105}
        rx={8}
        ry={4}
        {...OUT}
        strokeWidth={1.8}
        fill={GOLD}
        transform="rotate(20 92 105)"
      />
      <g {...act('rotate(-30deg)', [140, 80])}>
        <path d="M140 80C128 62 108 62 98 72C108 87 128 90 140 80Z" {...OUT} fill={GREEN} />
        <path d="M134 78C124 73 114 72 105 73" {...FINE} stroke={WHITE} strokeOpacity={0.5} />
      </g>
      <g {...act('rotate(30deg)', [140, 74])}>
        <path d="M140 74C152 56 172 56 182 66C172 81 152 84 140 74Z" {...OUT} fill={GREEN} />
        <path d="M146 72C156 67 166 66 175 67" {...FINE} stroke={WHITE} strokeOpacity={0.5} />
      </g>
      <Limb d="M140 90V64" fill={GREEN} w={4.6} />
      <g {...act('rotate(86deg)', [140, 65])}>
        <Limb d="M140 65V54" fill={GREEN} w={4.6} />
        {head(GOLD)}
        <g {...BEFORE}>{head(GREY)}</g>
        <circle cx={140} cy={34} r={13.5} {...OUT} fill={TAN} />
        <g {...AFTER}>
          <circle cx={135} cy={31.4} r={1.9} fill="var(--gx-text)" />
          <circle cx={145} cy={31.4} r={1.9} fill="var(--gx-text)" />
          <path d="M133.6 37Q140 43.6 146.4 37" {...OUT} strokeWidth={2.2} />
        </g>
        <g {...BEFORE}>
          <path d="M132.8 32.8L137 31.4M147.2 32.8L143 31.4" {...OUT} strokeWidth={2} />
          <path d="M135 40.4Q140 36.2 145 40.4" {...OUT} strokeWidth={2.2} />
        </g>
      </g>
      <path d="M121 94H159L155 107H125Z" {...OUT} fill={TAN} />
      <path d="M140 94H159L155 107H140Z" fill={SHADE} />
      <rect x={116} y={86} width={48} height={9.6} rx={3} {...OUT} fill={TAN} />
    </Frame>
  );
}

/* 11. Low-dose tamoxifen: the ribbon, and a tablet with one quarter of it,
   in the accent, taken out: the small dose. */
function Tamoxifen() {
  const ribbon = 'M58 106L96 40Q106 18 84 13Q62 18 72 40L110 106';
  return (
    <Frame>
      <Floor x={84} w={84} />
      <Floor x={196} w={86} />
      <path d={ribbon} {...OUT} strokeWidth={17.6} strokeLinecap="square" />
      <path d={ribbon} {...OUT} stroke={PINK} strokeWidth={13} strokeLinecap="square" />
      {/* The tablet, less a quarter. */}
      <path d="M196 62H232A36 36 0 1 1 196 26Z" {...OUT} fill={WHITE} />
      <path d="M160 62H196V98" {...FINE} />
      <path {...AFTER} d="M196 62H232A36 36 0 1 1 196 26Z" fill={SHADE} />
      <g {...AFTER}>
        <g className="gx-pic-pulse">
          <Glow x={218} y={40} r={30} />
        </g>
      </g>
      <g {...act('translate(-8px, 8px)')}>
        <path d="M204 54V18A36 36 0 0 1 240 54Z" {...OUT} fill={GREEN} />
        <path {...BEFORE} d="M204 54V18A36 36 0 0 1 240 54Z" {...OUT} fill={WHITE} />
        <path
          d="M211 30A22 22 0 0 1 228 47"
          {...OUT}
          stroke={WHITE}
          strokeOpacity={0.5}
          strokeWidth={2}
        />
      </g>
    </Frame>
  );
}

/** The picture for item `n` of the list. */
export function ItemPicture({ n }: { n: number }) {
  const pictures = [
    Rapamycin,
    Metformin,
    Acarbose,
    Zoledronate,
    Lithium,
    Ketamine,
    Ambroxol,
    Verapamil,
    Terazosin,
    Pramipexole,
    Tamoxifen,
  ];
  const Picture = pictures[n - 1] ?? Rapamycin;
  return <Picture />;
}

/* Ideas -------------------------------------------------------------------- */

const FLAT = { fill: 'var(--gx-ink-2)', fillOpacity: 0.24 } as const;

/* The patent runs out: the certificate, and a clock on it with the hand
   going round. Drawn in a 64 by 64 box and shown a fifth larger, so its
   outline is a fifth lighter than the other three's. */
function PatentEnds() {
  return (
    <>
      <rect x={7} y={5} width={36} height={46} rx={4} {...FLAT} />
      <rect x={7} y={5} width={36} height={46} rx={4} {...OUT} strokeWidth={1.9} />
      <path d="M15 16H35M15 24H35M15 32H25" {...INK} strokeWidth={2} strokeOpacity={0.45} />
      <circle cx={43} cy={43} r={17} fill="var(--gx-ground)" />
      <circle cx={43} cy={43} r={15} fill="var(--gx-accent)" />
      <circle cx={43} cy={43} r={10.5} fill="var(--gx-ground)" fillOpacity={0.9} />
      <path d="M43 43V36" stroke="var(--gx-accent)" strokeWidth={2.6} strokeLinecap="round" />
      <path
        className="gx-pic-turn"
        style={{ transformOrigin: '43px 43px' }}
        d="M43 43H50.5"
        stroke="var(--gx-accent)"
        strokeWidth={2.6}
        strokeLinecap="round"
      />
    </>
  );
}

/* Steps two to four are in the hand of the list's pictures, and tell one
   chain with three props: the coin, the pill, and the trial's clipboard. */

/** A coin seen edge on, as one of a stack; `x` is its left end. */
const coinEdge = (x: number, y: number, key?: number) => (
  <rect
    key={key}
    x={x}
    y={y}
    width={20}
    height={5.6}
    rx={2.8}
    {...OUT}
    strokeWidth={1.8}
    fill={TAN}
  />
);

/** A coin seen face on. */
const CoinFace = ({ x, y }: { x: number; y: number }) => (
  <>
    <circle cx={x} cy={y} r={6.4} {...OUT} strokeWidth={1.8} fill={TAN} />
    <path
      d={`M${x - 3} ${y - 1.2}A3.4 3.4 0 0 1 ${x + 1.2} ${y - 3}`}
      {...OUT}
      stroke={WHITE}
      strokeOpacity={0.75}
      strokeWidth={1.5}
    />
  </>
);

/** The pill: a capsule lying along x, centred on (x, y). */
const Capsule = ({ x, y, fill }: { x: number; y: number; fill: string }) => (
  <>
    <rect x={x - 9} y={y - 4} width={18} height={8} rx={4} {...OUT} strokeWidth={1.8} fill={fill} />
    <path d={`M${x} ${y - 4}V${y + 4}`} {...OUT} strokeWidth={1.4} />
  </>
);

/**
 * The trial's clipboard, standing with its left edge at `x`: three things
 * to check, and room at its head for the pill. `children` are drawn on its
 * sheet, in its own units.
 */
function Clipboard({ x, children }: { x: number; children?: ReactNode }) {
  return (
    <g transform={`translate(${x} 0)`}>
      <rect y={11} width={34} height={60} rx={4.4} {...OUT} strokeWidth={2.2} fill={TAN} />
      <rect x={4} y={17} width={26} height={50} rx={2} fill={WHITE} />
      <rect x={9} y={6} width={16} height={9} rx={3} {...OUT} strokeWidth={2} fill={SLATE} />
      {[37, 48, 59].map((y) => (
        <g key={y}>
          <rect x={7} y={y - 3.6} width={7.2} height={7.2} rx={1.6} {...OUT} strokeWidth={1.5} />
          <path d={`M17.8 ${y}H26.6`} {...OUT} strokeWidth={1.6} strokeOpacity={0.4} />
        </g>
      ))}
      {children}
    </g>
  );
}

/** A soft shadow on the floor, for a picture in the row. */
const RowFloor = ({ x, w }: { x: number; w: number }) => (
  <ellipse cx={x} cy={75.6} rx={w / 2} ry={2.6} fill="rgb(var(--gx-text-rgb) / 0.11)" />
);

/* A trial no longer pays: a balance. What a trial costs, a pile of coins
   that keeps growing, outweighs the one coin the pill would bring back. */
function NoReturn() {
  const dish = (x: number, y: number) =>
    `M${x - 16} ${y}H${x + 16}Q${x + 16} ${y + 6.4} ${x} ${y + 6.4}Q${x - 16} ${y + 6.4} ${x - 16} ${y}Z`;
  return (
    <>
      <RowFloor x={64} w={64} />
      <rect x={45} y={68} width={38} height={6.4} rx={3} {...OUT} strokeWidth={2} fill={TAN} />
      <Limb d="M64 68V20" fill={TAN} w={2.6} />
      {/* The beam: nearly level before, hard down under the cost after. */}
      <g {...act('rotate(11deg)', [64, 18])}>
        <g transform="rotate(-13 64 18)">
          <Limb d="M22 18H106" fill={TAN} w={2.6} />
        </g>
      </g>
      <circle cx={64} cy={18} r={4.6} {...OUT} strokeWidth={2} fill={TAN} />
      {/* What a trial costs. */}
      <g {...act('translate(0px, -8px)')}>
        <path d="M23.1 27.4L8.6 60M23.1 27.4L37.4 60" {...OUT} strokeWidth={1.5} />
        {[0, 1, 2].map((i) => coinEdge(i % 2 ? 14.4 : 12, 54.4 - i * 5.6, i))}
        <g {...AFTER}>
          <g {...act('translate(0px, -26px)')}>
            {coinEdge(11.4, 37.6)}
            {coinEdge(14.6, 32)}
            {coinEdge(12.4, 26.4)}
          </g>
        </g>
        <path d={dish(23, 60)} {...OUT} strokeWidth={2} fill={GREY} />
      </g>
      {/* What the pill would bring back. */}
      <g {...act('translate(0px, 8px)')}>
        <path d="M104.9 8.6L90.6 35M104.9 8.6L119.4 35" {...OUT} strokeWidth={1.5} />
        {coinEdge(95, 29.4)}
        <Capsule x={105} y={24.6} fill={GREEN} />
        <path d={dish(105, 35)} {...OUT} strokeWidth={2} fill={GREY} />
      </g>
    </>
  );
}

/* The trials go unfunded: the trial's clipboard waits beside a money box
   turned upside down and shaken. Nothing comes out. */
function Unfunded() {
  return (
    <>
      <RowFloor x={22} w={44} />
      <Clipboard x={5}>
        <Capsule x={17} y={26.4} fill={GREY} />
      </Clipboard>
      {/* Where its money should have landed. */}
      <ellipse
        className="gx-pic-blink"
        cx={78}
        cy={72}
        rx={10}
        ry={3.6}
        fill="none"
        stroke={GREEN}
        strokeWidth={2}
        strokeDasharray="3.6 3.2"
        strokeLinecap="round"
      />
      <path
        {...BEFORE}
        d="M51 24Q46.6 36 51 48M122 22Q126.4 34 122 46"
        {...OUT}
        stroke={GOLD}
        strokeWidth={2}
      />
      <g {...shake(7, [86, 36])}>
        {/* Drawn the right way up, then turned over: its legs in the air,
            the slot in its back facing the floor. */}
        <g transform="translate(86 36) rotate(200)">
          <rect
            x={-10}
            y={9}
            width={8.6}
            height={14}
            rx={3.4}
            {...OUT}
            strokeWidth={2}
            fill={PINK}
          />
          <rect
            x={14}
            y={9}
            width={8.6}
            height={14}
            rx={3.4}
            {...OUT}
            strokeWidth={2}
            fill={PINK}
          />
          <path d="M26 -5q7.4 -1.6 5.4 -8.4q-3.4 -5 -7.4 -0.6" {...OUT} strokeWidth={2} />
          <ellipse rx={27.4} ry={18.6} {...OUT} strokeWidth={2.2} fill={BLUSH} />
          <path d="M-24 8Q-6 22 20 12Q4 17.4 -24 8Z" fill={SHADE} />
          <rect
            x={-20}
            y={10}
            width={9.4}
            height={15}
            rx={3.6}
            {...OUT}
            strokeWidth={2}
            fill={BLUSH}
          />
          <rect
            x={4}
            y={10}
            width={9.4}
            height={15}
            rx={3.6}
            {...OUT}
            strokeWidth={2}
            fill={BLUSH}
          />
          <path d="M-20 20.6H-10.6M4 20.6H13.4" {...OUT} strokeWidth={1.6} />
          <path d="M-18 -14L-14.4 -25.4L-6 -17" {...OUT} strokeWidth={2} fill={BLUSH} />
          <ellipse cx={-27} cy={-2} rx={5.8} ry={7.6} {...OUT} strokeWidth={2} fill={PINK} />
          <circle cx={-28.6} cy={-4.6} r={1.1} fill="var(--gx-text)" />
          <circle cx={-28.6} cy={0.6} r={1.1} fill="var(--gx-text)" />
          <circle cx={-15} cy={-5} r={1.8} fill="var(--gx-text)" />
          <path d="M-5 -18.6H9" {...OUT} strokeWidth={3.4} />
        </g>
      </g>
    </>
  );
}

/* Public money has paid before: coins roll from a public building to the
   trial's clipboard, which gets its ticks, and the pill lights up. */
function PublicMoney() {
  const coins = [57, 69.4, 81.8];
  return (
    <>
      <RowFloor x={64} w={122} />
      <path d="M3 27L23 9L43 27Z" {...OUT} strokeWidth={2.2} fill={CREAM} />
      {[8.4, 17.2, 26, 34.8].map((x) => (
        <rect
          key={x}
          x={x}
          y={32}
          width={4.8}
          height={27}
          {...OUT}
          strokeWidth={1.8}
          fill={WHITE}
        />
      ))}
      <rect x={5} y={27} width={36} height={5} {...OUT} strokeWidth={2} fill={WHITE} />
      <rect x={3} y={59} width={40} height={5.4} {...OUT} strokeWidth={2} fill={CREAM} />
      <rect
        x={0.9}
        y={64.4}
        width={44.2}
        height={7}
        rx={1.6}
        {...OUT}
        strokeWidth={2}
        fill={CREAM}
      />
      <g {...AFTER}>
        <g className="gx-pic-pulse">
          <Glow x={107} y={27} r={22} />
        </g>
      </g>
      <Clipboard x={90}>
        <Capsule x={17} y={26.4} fill={GREEN} />
        <g {...BEFORE}>
          <Capsule x={17} y={26.4} fill={GREY} />
        </g>
        <path
          {...AFTER}
          d="M8.2 37.2L10.2 39.4L13.6 34.6M8.2 48.2L10.2 50.4L13.6 45.6M8.2 59.2L10.2 61.4L13.6 56.6"
          {...OUT}
          stroke={GREEN}
          strokeWidth={2.2}
        />
      </Clipboard>
      {/* The coins: at the building's foot before, on their way after. */}
      {coins.map((x, i) => {
        const run = x - 33 - i * 4;
        return (
          <g
            key={x}
            {...act(`translate(${-run}px, 0px) rotate(${-Math.round((run / 6.4) * 57.3)}deg)`, [
              x,
              64.6,
            ])}
          >
            <CoinFace x={x} y={64.6} />
          </g>
        );
      })}
    </>
  );
}

/**
 * The icon for one idea in the row, by the idea's id. It sits inside a row
 * item whose `--n` is its place in the row, which the loops add to their
 * delay, so the icons play from left to right. The first keeps its own
 * drawing, fitted to the wider box the other three need.
 */
export function IdeaIcon({ id }: { id: string }) {
  let picture: ReactNode;
  switch (id) {
    case 'patent-ends':
      picture = (
        <g transform="translate(27 1) scale(1.2)">
          <PatentEnds />
        </g>
      );
      break;
    case 'no-return':
      picture = <NoReturn />;
      break;
    case 'unfunded':
      picture = <Unfunded />;
      break;
    default:
      picture = <PublicMoney />;
  }
  return (
    <svg viewBox="0 0 128 80" aria-hidden className="gx-row h-[90px] w-[144px] shrink-0">
      {picture}
    </svg>
  );
}

/* The timeline ------------------------------------------------------------- */

const LINE = { ...INK, strokeWidth: 1.6 } as const;
const MARK = { ...LINE, stroke: 'var(--gx-mark)', strokeOpacity: 1, strokeWidth: 2.2 } as const;

/**
 * The picture for step `step` (0 to 3) of the timeline: a proposal sent,
 * weighed by reviewers, decided on, and the drug on its way to a trial. The
 * mark colour lights on each in turn along the track.
 */
export function TimelineIcon({ step, className }: { step: number; className?: string }) {
  const lit = { className: 'gx-pic-blink', style: turn(step) };
  const pictures = [
    // Sent: a sheet with its lines, and an arrow up and out.
    <g key="sent">
      <path d="M12 12H38Q41 12 41 15V49Q41 52 38 52H12Q9 52 9 49V15Q9 12 12 12Z" {...LINE} />
      <path d="M16 22H34M16 29H34M16 36H27" {...LINE} strokeOpacity={0.34} />
      <path {...lit} d="M53 40V14M46 21L53 14L60 21" {...MARK} />
    </g>,
    // Weighed: a balance, with the application in one pan.
    <g key="weighed">
      <path d="M32 13V51M22 52H42M12 19H52" {...LINE} />
      <path d="M12 19L6 35M12 19L18 35M5 35Q12 44 19 35" {...LINE} />
      <path d="M52 19L46 39M52 19L58 39M45 39Q52 48 59 39" {...LINE} />
      <rect {...lit} x={47} y={30} width={10} height={8} rx={1.5} {...MARK} />
    </g>,
    // Decided: a question asked, and a tick.
    <g key="decided">
      <path
        d="M12 10H42Q47 10 47 15V31Q47 36 42 36H25L15 45V36H12Q7 36 7 31V15Q7 10 12 10Z"
        {...LINE}
      />
      <path d="M22 20Q22 16 27 16Q32 16 32 20Q32 23 27 25V27" {...LINE} />
      <circle cx={27} cy={31} r={1.2} fill="var(--gx-text)" fillOpacity={0.7} />
      <g {...lit}>
        <circle cx={48} cy={45} r={10} {...MARK} fill="var(--gx-ground)" />
        <path d="M43.5 45L47 48.5L53 41.5" {...MARK} />
      </g>
    </g>,
    // Funded: a bottle of the drug, filled, on its way to the trial.
    <g key="funded">
      <path
        {...lit}
        d="M17 36H47V49Q47 54 42 54H22Q17 54 17 49Z"
        fill="var(--gx-mark)"
        fillOpacity={0.3}
        stroke="var(--gx-mark)"
        strokeWidth={1.6}
      />
      <rect x={21} y={9} width={22} height={9} rx={2.5} {...LINE} />
      <path d="M24 18V23Q17 24 17 30V49Q17 54 22 54H42Q47 54 47 49V30Q47 24 40 23V18" {...LINE} />
      <path d="M23 30H41" {...LINE} strokeOpacity={0.34} />
    </g>,
  ];
  return (
    <svg viewBox="0 0 64 64" aria-hidden className={cn('block', className)}>
      {pictures[step] ?? pictures[pictures.length - 1]}
    </svg>
  );
}
