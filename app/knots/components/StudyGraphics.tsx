import type { CSSProperties, ReactNode } from 'react';

/**
 * One small picture for each of the eleven study ideas: what the study
 * would look at, drawn in the page's own line (pale on night, warm where
 * something is found, let go or agreed on). They are pictures of the idea,
 * not of any result. Drawn complete; where motion is welcome each runs a
 * slow loop (knots.css, `k-sg-*`). The line styles are shared with the other
 * small pictures on the page.
 */

export const INK = {
  fill: 'none',
  stroke: 'var(--k-text)',
  strokeOpacity: 0.62,
  strokeWidth: 1.4,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;
export const FAINT = { ...INK, strokeOpacity: 0.24 } as const;
export const WARM = { ...INK, stroke: 'var(--k-amber)', strokeOpacity: 1 } as const;
export const COLD = { ...INK, stroke: 'var(--k-cold)', strokeOpacity: 1 } as const;

/** Its turn in a figure's sequence, and how far a sliding part travels. */
const turn = (i: number) => ({ '--i': i }) as CSSProperties;
const travel = (dx: number, dy = 0) => ({ '--dx': `${dx}px`, '--dy': `${dy}px` }) as CSSProperties;

function Frame({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 280 124" className="k-sg block h-auto w-full" aria-hidden>
      {children}
    </svg>
  );
}

/**
 * The warm glow every picture shares. Mount it once on a page that shows
 * them; each picture refers to it by id.
 */
export function StudyGraphicDefs() {
  return (
    <svg aria-hidden width={0} height={0} className="absolute">
      <defs>
        <radialGradient id="k-sg-glow">
          <stop offset="0" stopColor="var(--k-amber)" stopOpacity="0.7" />
          <stop offset="0.55" stopColor="var(--k-warm)" stopOpacity="0.22" />
          <stop offset="1" stopColor="var(--k-rose)" stopOpacity="0" />
        </radialGradient>
      </defs>
    </svg>
  );
}

const Glow = ({ x, y, r }: { x: number; y: number; r: number }) => (
  <circle cx={x} cy={y} r={r} fill="url(#k-sg-glow)" />
);

/** A patch of skin seen from above: the area a study maps or marks. */
const Patch = () => <rect x={44} y={12} width={192} height={100} rx={18} {...FAINT} />;

/* 1. What people who foam-roll feel: some a single knot, some a dull area, some nothing. */
function Feel() {
  const bubble = (x: number) =>
    `M${x + 8} 12H${x + 56}Q${x + 64} 12 ${x + 64} 20V46Q${x + 64} 54 ${x + 56} 54H${x + 28}L${x + 17} 64L${x + 19} 54H${x + 8}Q${x} 54 ${x} 46V20Q${x} 12 ${x + 8} 12Z`;
  const person = (x: number) => (
    <g {...FAINT} strokeOpacity={0.4}>
      <circle cx={x + 15} cy={80} r={6} />
      <path d={`M${x + 2} 104Q${x + 15} 86 ${x + 28} 104`} />
    </g>
  );
  return (
    <Frame>
      {[26, 108, 190].map((x) => (
        <g key={x}>
          <path d={bubble(x)} {...INK} />
          {person(x)}
        </g>
      ))}
      <g className="k-sg-blink" style={turn(0)}>
        <Glow x={58} y={33} r={18} />
        <circle cx={58} cy={33} r={5} fill="var(--k-amber)" />
        <circle cx={58} cy={33} r={10} {...WARM} strokeDasharray="2 4" />
      </g>
      <g className="k-sg-blink" style={turn(1)}>
        <rect x={120} y={25} width={40} height={16} rx={8} fill="var(--k-cold)" fillOpacity={0.3} />
        <path d="M128 29v8M136 29v8M144 29v8M152 29v8" {...COLD} strokeOpacity={0.7} />
      </g>
      <path
        className="k-sg-blink"
        style={turn(2)}
        d="M206 33H238"
        {...INK}
        strokeOpacity={0.4}
        strokeDasharray="1 6"
      />
    </Frame>
  );
}

/**
 * A hand seen from the side, its index finger out and pointing right, the
 * other fingers curled under. The fingertip is at (-1, -1.5).
 */
const PointingHand = () => (
  <g {...INK} strokeOpacity={0.8}>
    <path
      d="M-66 -6L-46 -7C-40 -8 -34 -9 -28 -8.5L-5 -5.5C0 -5 1.5 2.5 -5 2.5L-21 3.5C-16 4 -15.5 10.5 -21 10.5C-17 11 -17 17 -22.5 17C-19.5 17.5 -20 23 -26 22.5C-34 23 -42 20 -46 17L-66 17Z"
      fill="var(--k-night-3)"
    />
    <path
      d="M-45 -1.5C-39 -5 -31 -4 -26 0C-24.5 2 -26.5 4 -29 3C-33 1.5 -38 2 -41 5M-58 -6.4V17"
      strokeOpacity={0.5}
    />
  </g>
);

/* 2. Whether another hand can feel a knot: the owner's finger on it, and another's. */
function Hand() {
  return (
    <Frame>
      {/* A back, seen from behind. */}
      <path
        d="M130 2V10C130 19 99 19 95 34C93 62 103 92 105 124M150 2V10C150 19 181 19 185 34C187 62 177 92 175 124"
        {...FAINT}
      />
      <path d="M119 38Q112 56 121 74M161 38Q168 56 159 74" {...FAINT} strokeOpacity={0.16} />
      <g className="k-sg-blink">
        <Glow x={140} y={58} r={26} />
      </g>
      <circle cx={140} cy={58} r={6} {...WARM} />
      <g transform="translate(132 59.5)">
        <PointingHand />
      </g>
      {/* The other hand comes in to find the same spot, blind to the first. */}
      <g transform="translate(148 59.5) scale(-1 1)">
        <g className="k-sg-slide" style={travel(-34)}>
          <PointingHand />
        </g>
      </g>
    </Frame>
  );
}

/* 3. What an instrument finds: a probe over a felt knot, then a matched spot, and its screen. */
function Instrument() {
  return (
    <Frame>
      <defs>
        <clipPath id="k-sg-cable">
          <rect x={0} y={0} width={179} height={124} />
        </clipPath>
      </defs>
      {/* Skin and the layers under it; a felt knot and a matched spot. */}
      <path d="M12 80H164" {...INK} />
      <path d="M12 92H164M12 103H164M12 114H164" {...FAINT} />
      <circle cx={58} cy={98} r={11} {...COLD} strokeDasharray="2 4" />
      <circle cx={124} cy={98} r={11} {...INK} strokeOpacity={0.4} strokeDasharray="2 4" />
      {/* The probe and its lead, which runs behind the screen. */}
      <g clipPath="url(#k-sg-cable)">
        <g transform="translate(58 0)">
          <g className="k-sg-slide" style={travel(66)}>
            <path d="M0 36C0 14 28 12 32 30C35 44 46 50 58 50H220" {...INK} strokeOpacity={0.4} />
            <path
              d="M0 79L-13 114M0 79L-4.5 116M0 79L4.5 116M0 79L13 114"
              {...WARM}
              strokeOpacity={0.5}
              strokeWidth={1}
            />
            <rect x={-11} y={36} width={22} height={30} rx={6} {...INK} fill="var(--k-night-3)" />
            <rect x={-15} y={64} width={30} height={14} rx={4} {...INK} fill="var(--k-night-3)" />
          </g>
        </g>
      </g>
      {/* What the instrument shows: something at the knot, to compare with the matched spot. */}
      <rect x={178} y={14} width={90} height={68} rx={7} {...INK} fill="var(--k-night-3)" />
      <path d="M223 82V95M204 97H242" {...INK} />
      <path d="M223 22L197.3 60.1A46 46 0 0 0 248.7 60.1Z" {...INK} strokeOpacity={0.45} />
      <path
        d="M211.8 38.6A20 20 0 0 0 234.2 38.6M206.2 46.9A30 30 0 0 0 239.8 46.9M201.8 53.5A38 38 0 0 0 244.2 53.5"
        {...FAINT}
      />
      <g className="k-sg-seen">
        <Glow x={223} y={49} r={14} />
        <circle cx={223} cy={49} r={3} fill="var(--k-amber)" />
      </g>
    </Frame>
  );
}

/* 4. Catch a knot as it lets go: a button marks the felt release on a running trace. */
function Catch() {
  return (
    <Frame>
      <rect x={20} y={88} width={44} height={10} rx={3} {...INK} />
      <g className="k-sg-press">
        <rect x={31} y={78} width={22} height={10} rx={4} fill="var(--k-amber)" fillOpacity={0.9} />
        <rect x={35} y={28} width={14} height={48} rx={7} {...INK} />
      </g>
      <path d="M176 16V108" {...WARM} strokeOpacity={0.7} strokeDasharray="2 5" />
      <path
        className="k-sg-draw"
        pathLength={1}
        d="M84 62C92 54 96 70 104 62S116 54 124 62S136 70 144 62S156 54 164 62L176 62"
        {...COLD}
        strokeWidth={1.7}
      />
      <g className="k-sg-draw-late">
        <path pathLength={1} d="M176 62C184 26 206 24 264 26" {...WARM} strokeWidth={1.7} />
        <path
          pathLength={1}
          d="M176 62C196 60 226 54 264 50"
          {...INK}
          stroke="var(--k-rose)"
          strokeOpacity={1}
        />
        <path pathLength={1} d="M176 62H264" {...INK} strokeOpacity={0.5} />
        <path pathLength={1} d="M176 62C196 68 226 86 264 90" {...COLD} />
      </g>
      <circle cx={176} cy={62} r={3.4} fill="var(--k-amber)" />
    </Frame>
  );
}

/* 5. Where knots sit: marked knots set against a map of the vessels, and against chance. */
function Where() {
  const vessels: [number, number][] = [
    [70, 32],
    [96, 58],
    [82, 90],
    [120, 36],
    [132, 74],
    [152, 98],
    [160, 50],
    [180, 28],
    [188, 80],
    [208, 54],
    [216, 94],
    [112, 100],
  ];
  const knots: [number, number][] = [
    [96, 58],
    [160, 50],
    [188, 80],
    [140, 24],
    [222, 72],
  ];
  return (
    <Frame>
      <Patch />
      {vessels.map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r={2.6} fill="var(--k-cold)" />
      ))}
      {/* The same marks shifted, as a test against chance, and back. */}
      <g className="k-sg-shift" style={travel(17, -12)}>
        {knots.map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r={8} {...WARM} />
        ))}
      </g>
    </Frame>
  );
}

const GROUND = 112;
const round = (v: number) => Math.round(v * 10) / 10;

/** A person standing, seen from behind. Sizes are in the picture's own units. */
interface Body {
  x: number;
  age: number;
  h: number;
  head: number;
  /** Neck showing under the head: none once the head has sunk between the shoulders. */
  neck: number;
  /** Half the neck's width, as a share of the head's height. */
  nape: number;
  /** Half the width across the shoulders, and how far they drop from the neck. */
  shoulder: number;
  slope: number;
  arm: number;
  waist: number;
  hip: number;
  /** Where the legs part, as a share of the height, and how far each foot stands from the middle. */
  fork: number;
  stance: number;
  /** How many knots are counted on the back, and how large each is drawn. */
  knots: number;
  dot: number;
  /** How rounded the upper back is, from 0 (straight) to 1 (stooped). */
  hunch?: number;
  /** Degrees the body leans on a stick. */
  lean?: number;
}

/** Childhood to old age: taller, then broader, then smaller and bent, with more knots each time. */
const PEOPLE: Body[] = [
  {
    x: 42,
    age: 8,
    h: 54,
    head: 10.6,
    neck: 1,
    nape: 0.2,
    shoulder: 7.7,
    slope: 1.6,
    arm: 3.1,
    waist: 5.2,
    hip: 5.8,
    fork: 0.57,
    stance: 3.3,
    knots: 0,
    dot: 0,
  },
  {
    x: 100,
    age: 25,
    h: 95,
    head: 12.4,
    neck: 3,
    nape: 0.21,
    shoulder: 12.7,
    slope: 2.8,
    arm: 4.3,
    waist: 7.3,
    hip: 9.2,
    fork: 0.52,
    stance: 5,
    knots: 1,
    dot: 1.9,
  },
  {
    x: 161,
    age: 50,
    h: 93,
    head: 12.4,
    neck: 2,
    nape: 0.23,
    shoulder: 13.1,
    slope: 3.6,
    arm: 4.6,
    waist: 9.6,
    hip: 10.6,
    fork: 0.53,
    stance: 5.5,
    hunch: 0.25,
    knots: 3,
    dot: 2.3,
  },
  {
    x: 221,
    age: 80,
    h: 80,
    head: 11.6,
    neck: 0,
    nape: 0.3,
    shoulder: 11.4,
    slope: 4.6,
    arm: 3.9,
    waist: 8.8,
    hip: 9.8,
    fork: 0.56,
    stance: 6.2,
    hunch: 1,
    knots: 6,
    dot: 2.6,
    lean: 4.5,
  },
];

/** Where a knot might sit on a back: across it and down it, as fractions. */
const BACK_SPOTS: [number, number][] = [
  [0.45, 0.22],
  [-0.5, 0.4],
  [0.2, 0.62],
  [-0.42, 0.84],
  [0.55, 0.92],
  [-0.3, 0.07],
];

/** The lines of a body that the outline, the knots and a stick are all set from. */
function frame(b: Body) {
  const crown = b.head / 2;
  const nape = b.head * b.nape;
  // Where the neck leaves the head, and where it meets the shoulders.
  const jaw = crown * (1 + Math.sqrt(1 - (nape / (b.head * 0.4)) ** 2));
  const base = Math.max(jaw, b.head + b.neck);
  const shoulders = base + b.slope;
  // The arms hang a little away from the body, so each reads apart from it.
  const out = b.h * 0.075;
  return {
    top: GROUND - b.h,
    crown,
    nape,
    jaw,
    base,
    shoulders,
    out,
    armpit: shoulders + b.arm * 1.15,
    wrist: b.h * 0.57 - b.arm / 2,
    waist: b.h * 0.41,
    hips: b.h * 0.5,
    fork: b.h * b.fork,
    ankle: b.h * 0.05,
    toe: b.h * 0.022,
  };
}

/** One side of a body's outline, from the top of the head round to where the legs part. */
function side(b: Body, s: 1 | -1) {
  const f = frame(b);
  const at = (x: number, y: number) => `${round(b.x + s * x)} ${round(f.top + y)}`;
  // Arcs turn the other way on the mirrored side.
  const turns = s === 1 ? 1 : 0;
  const hand = b.shoulder + f.out;
  const foot = b.stance + f.ankle / 2;
  const heel = b.stance - f.ankle / 2;
  const ankle = b.h - f.toe * 1.7;
  // A stooped back rounds up and out from the neck where a straight one slopes away.
  const k = b.hunch ?? 0;
  return [
    `M${at(0, 0)}`,
    `A${round(b.head * 0.4)} ${round(f.crown)} 0 0 ${turns} ${at(f.nape, f.jaw)}`,
    `L${at(f.nape, f.base)}`,
    `C${at(f.nape + 0.6 + k * 4, f.base + b.slope * 0.8 * (1 - k) - k)} ${at(b.shoulder * (0.52 + 0.36 * k), f.shoulders - 0.3 - k * b.slope * 0.7)} ${at(b.shoulder - b.arm * 0.6, f.shoulders)}`,
    `Q${at(b.shoulder, f.shoulders)} ${at(b.shoulder, f.shoulders + b.arm * 0.6)}`,
    `L${at(hand, f.wrist)}`,
    `A${round(b.arm / 2)} ${round(b.arm / 2)} 0 0 ${turns} ${at(hand - b.arm, f.wrist)}`,
    `L${at(b.shoulder - b.arm, f.armpit)}`,
    `C${at(b.shoulder - b.arm, f.armpit + (f.waist - f.armpit) * 0.5)} ${at(b.waist, f.waist - (f.waist - f.armpit) * 0.3)} ${at(b.waist, f.waist)}`,
    `C${at(b.waist, f.waist + (f.hips - f.waist) * 0.5)} ${at(b.hip, f.hips - (f.hips - f.waist) * 0.5)} ${at(b.hip, f.hips)}`,
    `C${at(b.hip, f.hips + (b.h - f.hips) * 0.42)} ${at(foot + 0.9, b.h * 0.8)} ${at(foot, ankle)}`,
    // The foot, turned a little out.
    `C${at(foot, b.h - f.toe)} ${at(foot + f.toe, b.h - f.toe)} ${at(foot + f.toe, b.h - f.toe * 0.45)}`,
    `Q${at(foot + f.toe, b.h)} ${at(foot + f.toe * 0.5, b.h)}`,
    `L${at(heel + f.toe * 0.6, b.h)}`,
    `Q${at(heel, b.h)} ${at(heel, b.h - f.toe * 0.6)}`,
    `L${at(heel, ankle)}`,
    `L${at(1, f.fork + 2.6)}`,
    `Q${at(0.2, f.fork)} ${at(0, f.fork)}`,
  ].join('');
}

/** A walking stick under the right hand of a body that leans on it. */
function stick(b: Body) {
  const f = frame(b);
  const lean = ((b.lean ?? 0) * Math.PI) / 180;
  // The hand, carried over by the lean about the feet.
  const dx = b.shoulder + f.out - b.arm / 2;
  const dy = f.wrist - b.h;
  const x = b.x + dx * Math.cos(lean) - dy * Math.sin(lean);
  const y = GROUND + dx * Math.sin(lean) + dy * Math.cos(lean);
  return `M${round(x + 3.4)} ${GROUND}L${round(x + 1)} ${round(y - 3.4)}q-0.5 -2.8 -3.6 -2.2`;
}

/* 6. Whether knots grow with age: counted on backs from childhood to old age. */
function Age() {
  return (
    <Frame>
      <path d="M16 112H264M258 107.5L264 112L258 116.5" {...FAINT} />
      {PEOPLE.map((b, p) => {
        const f = frame(b);
        const chest = b.shoulder - b.arm;
        return (
          <g key={b.age}>
            {b.lean && <path d={stick(b)} {...INK} strokeOpacity={0.5} />}
            <g transform={b.lean ? `rotate(${b.lean} ${b.x} ${GROUND})` : undefined}>
              <path d={side(b, 1) + side(b, -1)} {...INK} fill="var(--k-night-3)" />
              {b.knots > 0 && (
                <g className="k-sg-blink" style={turn(p)}>
                  {BACK_SPOTS.slice(0, b.knots).map(([across, down]) => {
                    const x = round(b.x + across * chest);
                    const y = round(f.top + f.shoulders + down * (f.waist - f.shoulders));
                    return (
                      <g key={`${across}-${down}`}>
                        <Glow x={x} y={y} r={round(b.dot * 3.4)} />
                        <circle cx={x} cy={y} r={b.dot} fill="var(--k-amber)" />
                      </g>
                    );
                  })}
                </g>
              )}
            </g>
            <path d={`M${b.x} ${GROUND}v3.5`} {...FAINT} />
            <text x={b.x} y={122.5} textAnchor="middle">
              {b.age}
            </text>
          </g>
        );
      })}
    </Frame>
  );
}

/* 7. What is already recorded: old scans and surgeons' records, read again. */
function Recorded() {
  return (
    <Frame>
      <rect x={66} y={12} width={112} height={72} rx={6} {...FAINT} />
      <rect x={54} y={22} width={112} height={72} rx={6} {...FAINT} strokeOpacity={0.36} />
      <rect x={42} y={32} width={112} height={72} rx={6} {...INK} fill="var(--k-night-2)" />
      <path d="M98 40L72 86A52 52 0 0 0 124 86Z" {...INK} strokeOpacity={0.45} />
      <path
        d="M86 62A26 26 0 0 0 110 62M80 72A38 38 0 0 0 116 72M76 80A46 46 0 0 0 120 80"
        {...FAINT}
        strokeOpacity={0.3}
      />
      <g {...FAINT} strokeOpacity={0.36}>
        <rect x={200} y={24} width={56} height={78} rx={6} />
        <rect x={218} y={19} width={20} height={9} rx={3} fill="var(--k-night-2)" fillOpacity={1} />
        <path d="M210 44H246M210 56H246M210 68H238M210 80H246" />
      </g>
      <g className="k-sg-slide" style={travel(34, 8)}>
        <Glow x={86} y={62} r={20} />
        <circle cx={86} cy={62} r={3} fill="var(--k-amber)" />
        <circle cx={86} cy={62} r={15} {...INK} strokeOpacity={0.95} strokeWidth={1.7} />
        <path d="M97 73L110 86" {...INK} strokeOpacity={0.95} strokeWidth={3} />
      </g>
    </Frame>
  );
}

/* 8. What cadavers show: tissue under a microscope, and what marks the place. */
function Cadavers() {
  return (
    <Frame>
      <defs>
        <clipPath id="k-sg-lens">
          <circle cx={206} cy={62} r={46} />
        </clipPath>
      </defs>
      {/* A microscope, with a slide on its stage. */}
      <rect x={44} y={102} width={72} height={7} rx={3.5} {...INK} />
      <path d="M104 102C121 84 114 52 85 45" {...INK} strokeWidth={4.5} strokeOpacity={0.4} />
      <g transform="rotate(-28 73 40)">
        <rect x={68.5} y={6} width={9} height={11} rx={2} {...INK} />
        <rect x={66} y={16} width={14} height={44} rx={3} {...INK} fill="var(--k-night-3)" />
        <rect x={69.5} y={60} width={7} height={8} rx={1.5} {...INK} />
      </g>
      <circle cx={110} cy={64} r={5} {...INK} fill="var(--k-night-3)" />
      <rect x={60} y={75} width={52} height={5} rx={2} {...INK} fill="var(--k-night-3)" />
      <rect x={72} y={71} width={28} height={4} rx={1} {...WARM} strokeOpacity={0.85} />
      <path d="M86 96V102M79 93A7 3 0 0 0 93 93A7 3 0 0 0 79 93Z" {...INK} strokeOpacity={0.45} />
      {/* What it shows, enlarged. */}
      <path d="M97 70L171 32M97 76L172 93" {...FAINT} strokeDasharray="2 4" />
      <g clipPath="url(#k-sg-lens)">
        <circle cx={206} cy={62} r={46} fill="var(--k-night-3)" />
        <g className="k-sg-drift">
          <path d="M142 34q16 -5 32 0t32 0t32 0t32 0" {...INK} strokeOpacity={0.5} />
          <path d="M142 60H276M142 66H276" {...INK} strokeOpacity={0.75} />
          <path d="M142 92q16 -5 32 0t32 0t32 0t32 0" {...INK} strokeOpacity={0.4} />
          <Glow x={206} y={63} r={24} />
          <path d="M208 112C202 92 214 80 206 63L206 12" {...WARM} strokeWidth={2} />
          <ellipse cx={206} cy={63} rx={11} ry={4.5} {...WARM} />
        </g>
      </g>
      <circle cx={206} cy={62} r={46} {...INK} strokeOpacity={0.9} strokeWidth={1.7} />
    </Frame>
  );
}

/* 9. Whether animals have knots: found along a horse's back, as bodyworkers report them. */
function Animals() {
  return (
    <Frame>
      <path d="M30 110H250" {...FAINT} />
      {/* The far legs, fainter, then the horse in profile: head low, facing left. */}
      <path
        d="M122 73L127 90L124 102L126 109M174 73L184 89L180 102L182 109"
        {...INK}
        strokeOpacity={0.3}
      />
      <path
        d="M104 58C100 52 96 46 91 42C86 47 79 51 71 53L63 56C57 57 54 53 57 48L74 24C75 19 76 14 78 9L84 18C99 21 112 29 122 39C137 44 154 44 170 40C183 37 193 42 194 53C194 61 191 67 185 71C168 76 134 76 116 72C109 69 105 64 104 58Z"
        {...INK}
      />
      <path d="M114 72L111 90L113 102L110 109M186 71L195 88L190 102L192 109" {...INK} />
      {/* Hooves, the mane along the crest, the tail, an eye and a nostril. */}
      <path d="M106 110H114M122 110H130M178 110H186M188 110H196" {...INK} strokeWidth={2.2} />
      <path
        d="M87 21C99 25 110 32 119 40M90 27C98 30 105 35 111 41"
        {...INK}
        strokeOpacity={0.34}
      />
      <path d="M193 46C204 50 209 66 205 90M194 50C201 56 203 70 200 86" {...INK} />
      <circle cx={72} cy={32} r={1.5} fill="var(--k-text)" fillOpacity={0.7} />
      <circle cx={60.5} cy={51.5} r={1} fill="var(--k-text)" fillOpacity={0.5} />
      {[
        [132, 50],
        [152, 51],
        [171, 48],
      ].map(([x, y], i) => (
        <g key={x} className="k-sg-blink" style={turn(i)}>
          <Glow x={x} y={y} r={13} />
          <circle cx={x} cy={y} r={5} {...WARM} />
        </g>
      ))}
    </Frame>
  );
}

/* 10. Acupoints on perforators: the classical points along a forearm, against its vessels. */
function Acupoints() {
  const points: [number, number, boolean][] = [
    [40, 67.4, false],
    [74, 66.5, true],
    [106, 65.8, false],
    [136, 65, true],
    [162, 64.3, false],
    [198, 61.7, false],
  ];
  const vessels: [number, number][] = [
    [74, 66.5],
    [136, 65],
    [28, 50],
    [54, 86],
    [90, 48],
    [116, 82],
    [152, 52],
    [168, 73],
    [196, 74],
    [22, 82],
  ];
  return (
    <Frame>
      {/* A forearm, palm up, and the hand. */}
      <path
        d="M10 40C70 34 130 46 176 50C186 48 192 45 196.9 42.7L214.9 25.7A4.5 4.5 0 0 1 221.1 32.3L207 47H252A4.25 4.25 0 0 1 252 55.5H258A4.25 4.25 0 0 1 258 64H253A4.25 4.25 0 0 1 253 72.5H242A4.25 4.25 0 0 1 242 81H216C200 84 186 82 176 78C130 84 70 100 10 96"
        {...INK}
        strokeOpacity={0.5}
      />
      <path d="M224 55.5H252M224 64H253M224 72.5H242M176 53Q173 64 176 76" {...FAINT} />
      {/* A channel along it, and its points. */}
      <path
        d="M16 68C70 67 130 65 176 64L214 60H256"
        {...INK}
        strokeOpacity={0.4}
        strokeDasharray="1 5"
      />
      {points
        .filter(([, , on]) => on)
        .map(([x, y], i) => (
          <g key={x} className="k-sg-blink" style={turn(i * 2)}>
            <Glow x={x} y={y} r={17} />
            <circle cx={x} cy={y} r={8.5} {...WARM} />
          </g>
        ))}
      {vessels.map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r={2.6} fill="var(--k-cold)" />
      ))}
      {points.map(([x, y]) => (
        <path
          key={x}
          d={`M${x} ${y - 4.5}L${x + 4.5} ${y}L${x} ${y + 4.5}L${x - 4.5} ${y}Z`}
          {...INK}
          strokeOpacity={0.9}
        />
      ))}
      {/* A needle at one of them. */}
      <path d="M106 65.8L115 27" {...INK} strokeOpacity={0.85} strokeWidth={1} />
      <path d="M115 27L117.6 16" {...INK} strokeOpacity={0.85} strokeWidth={3} />
    </Frame>
  );
}

/** The vessels' slow rhythm, going still for a stretch and then returning. */
const VASOMOTION = (() => {
  const points: string[] = [];
  for (let x = 122; x <= 266; x += 2) {
    const edge = Math.min(Math.abs(x - 176), Math.abs(x - 226));
    const still = x > 176 && x < 226 ? Math.max(0.05, 1 - edge / 9) : 1;
    points.push(`${x} ${(58 + 14 * still * Math.sin((x - 122) / 7.6)).toFixed(1)}`);
  }
  return `M${points.join('L')}`;
})();

/* 11. Whether vasomotion stops in deep meditation: a sitter, and the rhythm through a cessation. */
function Vasomotion() {
  return (
    <Frame>
      <path d="M8 108H108" {...FAINT} />
      {/* Someone sitting, legs crossed, a sensor at the head. */}
      <circle cx={58} cy={28} r={9} {...INK} />
      <path d="M26 88C30 70 36 52 49 45Q58 41 67 45C80 52 86 70 90 88" {...INK} />
      <path d="M47 58C46 68 46 78 49 86M69 58C70 68 70 78 67 86" {...INK} strokeOpacity={0.36} />
      <path
        d="M18 95C30 84 50 86 58 94C66 86 86 84 98 95C86 105 66 103 58 97C50 103 30 105 18 95Z"
        {...INK}
      />
      <path d="M49.6 24.5Q58 20.5 66.4 24.5" {...WARM} />
      <path d="M68 24C92 16 100 58 122 58" {...WARM} strokeOpacity={0.5} strokeWidth={1} />
      <circle cx={66.8} cy={24.6} r={2.2} fill="var(--k-amber)" />
      {/* The cessation, marked as it is reported. */}
      <rect
        className="k-sg-blink"
        x={176}
        y={22}
        width={50}
        height={72}
        fill="var(--k-amber)"
        fillOpacity={0.09}
      />
      <path d="M176 18V98M226 18V98" {...WARM} strokeOpacity={0.7} strokeDasharray="2 5" />
      <path className="k-sg-draw" pathLength={1} d={VASOMOTION} {...COLD} strokeWidth={1.7} />
    </Frame>
  );
}

/* 12. Characterise runaway release: someone tells of the chain, and it is written down. */
function Characterise() {
  const chain = [84, 106, 128, 150, 172];
  return (
    <Frame>
      {/* The one who has lived it, and the one who asks. */}
      <circle cx={34} cy={68} r={9} {...INK} />
      <path d="M12 108Q34 80 56 108" {...INK} />
      <g {...INK} strokeOpacity={0.4}>
        <circle cx={246} cy={68} r={9} />
        <path d="M224 108Q246 80 268 108" />
      </g>
      {/* What they describe: one release setting off the next. */}
      <path
        d="M68 12H188Q196 12 196 20V50Q196 58 188 58H82L62 68L68 58Q60 58 60 50V20Q60 12 68 12Z"
        {...INK}
      />
      <path
        d="M90.5 35H99.5M112.5 35H121.5M134.5 35H143.5M156.5 35H165.5"
        {...FAINT}
        strokeOpacity={0.4}
      />
      {chain.map((x, i) => (
        <g key={x} className="k-sg-blink" style={turn(i)}>
          <Glow x={x} y={35} r={13} />
          <circle cx={x} cy={35} r={6} {...WARM} />
        </g>
      ))}
      {/* The account, written down. */}
      <rect x={178} y={70} width={42} height={44} rx={4} {...INK} fill="var(--k-night-3)" />
      <g className="k-sg-write">
        {[81, 90, 99].map((y, i) => (
          <path
            key={y}
            style={turn(i)}
            d={`M185 ${y}H${i === 2 ? 202 : 213}`}
            {...INK}
            strokeOpacity={0.45}
          />
        ))}
      </g>
      <path d="M206 102L221 80" {...INK} strokeOpacity={0.9} strokeWidth={2.6} />
    </Frame>
  );
}

/* 13. Examine someone in runaway release: imaged while it runs, and again as it settles. */
function Examine() {
  const chain: [number, number][] = [
    [78, 67.2],
    [98, 66.2],
    [118, 67.4],
    [138, 70.6],
  ];
  const frames = [166, 198, 230];
  return (
    <Frame>
      {/* Someone lying on a couch, face down. */}
      <rect x={22} y={92} width={210} height={7} rx={3.5} {...INK} />
      <path d="M42 99V113M212 99V113" {...INK} strokeOpacity={0.45} />
      <rect x={27} y={85} width={28} height={7} rx={3.5} {...FAINT} />
      <circle cx={42} cy={76} r={9} {...INK} />
      <path
        d="M55 91C53 76 66 66 86 66C110 66 128 68 146 72C172 78 198 84 222 86Q229 87 228 91"
        {...INK}
      />
      {/* The chain of releases along the back. */}
      <path
        d="M78 67.2L98 66.2L118 67.4L138 70.6"
        {...WARM}
        strokeOpacity={0.5}
        strokeDasharray="1 4"
      />
      {chain.map(([x, y], i) => (
        <g key={x} className="k-sg-blink" style={turn(i)}>
          <Glow x={x} y={y} r={12} />
          <circle cx={x} cy={y} r={4} fill="var(--k-amber)" />
        </g>
      ))}
      {/* A probe on it. */}
      <g transform="translate(98 0)">
        <g className="k-sg-slide" style={travel(40, 4)}>
          <path d="M0 30C0 12 -20 14 -30 2" {...INK} strokeOpacity={0.4} />
          <rect x={-9} y={28} width={18} height={22} rx={5} {...INK} fill="var(--k-night-3)" />
          <rect x={-12} y={48} width={24} height={12} rx={4} {...INK} fill="var(--k-night-3)" />
        </g>
      </g>
      {/* The same place, imaged again as it settles. */}
      <path d="M166 50H256" {...FAINT} />
      {frames.map((x, i) => (
        <g key={x}>
          <rect
            x={x}
            y={14}
            width={26}
            height={26}
            rx={4}
            {...INK}
            strokeOpacity={i === 0 ? 0.8 : 0.45}
          />
          <path d={`M${x + 13} 46V54`} {...INK} strokeOpacity={0.4} />
          <g className="k-sg-blink" style={turn(i)}>
            <Glow x={x + 13} y={27} r={11 - i * 3} />
            <circle
              cx={x + 13}
              cy={27}
              r={4 - i * 1.1}
              fill="var(--k-amber)"
              fillOpacity={0.9 - i * 0.2}
            />
          </g>
        </g>
      ))}
    </Frame>
  );
}

const GRAPHICS: Record<number, () => ReactNode> = {
  1: Feel,
  2: Hand,
  3: Instrument,
  4: Catch,
  5: Where,
  6: Age,
  7: Recorded,
  8: Cadavers,
  9: Animals,
  10: Acupoints,
  11: Vasomotion,
  12: Characterise,
  13: Examine,
};

/** The picture for study `n` (1 to 13); nothing for a number without one. */
export function StudyGraphic({ n }: { n: number }) {
  const Graphic = GRAPHICS[n];
  return Graphic ? <Graphic /> : null;
}
