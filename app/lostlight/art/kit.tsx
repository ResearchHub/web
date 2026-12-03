import type { CSSProperties, ReactNode } from 'react';

/**
 * The page's drawing kit: the flat shapes every picture on /lostlight is
 * built from, the hero's figure and the small pictures alike, so they read
 * as one hand. Shapes have no outlines: a thing is a flat fill, a darker
 * fill for its shaded side, and a soft glow if it shines. Colours are the
 * page's own (`--ll-*` in lostlight.css).
 *
 * Everything here is plain SVG with no state, so it renders on the server
 * and inside client figures alike. Coordinates are rounded so the server's
 * drawing and the browser's agree to the digit.
 */

export const P = {
  ground: 'var(--ll-ground)',
  ground2: 'var(--ll-ground-2)',
  ground3: 'var(--ll-ground-3)',
  night: 'var(--ll-night)',
  deep: 'var(--ll-deep)',
  indigo: 'var(--ll-indigo)',
  violet: 'var(--ll-violet)',
  lilac: 'var(--ll-lilac)',
  pale: 'var(--ll-pale)',
  pink: 'var(--ll-pink)',
  magenta: 'var(--ll-magenta)',
  coral: 'var(--ll-coral)',
  gold: 'var(--ll-accent)',
  goldDeep: 'var(--ll-accent-deep)',
  cream: 'var(--ll-cream)',
  teal: 'var(--ll-teal)',
  cyan: 'var(--ll-cyan)',
  blue: 'var(--ll-blue)',
  sea: 'var(--ll-sea)',
  white: '#ffffff',
} as const;

export type Tone = 'gold' | 'white' | 'cyan' | 'pink' | 'violet';

export const r2 = (v: number) => Math.round(v * 100) / 100;

/** A small seeded generator, so a field of stars is the same on every render. */
export function seeded(seed: number) {
  let a = seed % 2147483647;
  if (a <= 0) a += 2147483646;
  return () => {
    a = (a * 16807) % 2147483647;
    return (a - 1) / 2147483646;
  };
}

/**
 * The soft glows every picture shares. The shell mounts it once for every
 * /lostlight route; a picture refers to a glow by its tone (`Glow`).
 */
export function KitDefs() {
  const tones: [Tone, string][] = [
    ['gold', 'var(--ll-accent)'],
    ['white', '#ffffff'],
    ['cyan', 'var(--ll-cyan)'],
    ['pink', 'var(--ll-pink)'],
    ['violet', 'var(--ll-violet)'],
  ];
  return (
    <svg aria-hidden width={0} height={0} className="absolute">
      <defs>
        {tones.map(([tone, colour]) => (
          <radialGradient key={tone} id={`ll-g-${tone}`}>
            <stop offset="0" stopColor={colour} stopOpacity="0.7" />
            <stop offset="0.45" stopColor={colour} stopOpacity="0.22" />
            <stop offset="1" stopColor={colour} stopOpacity="0" />
          </radialGradient>
        ))}
      </defs>
    </svg>
  );
}

/** A soft round glow behind something that shines. */
export function Glow({
  x,
  y,
  r,
  tone = 'gold',
  opacity = 1,
  className,
  style,
}: {
  x: number;
  y: number;
  r: number;
  tone?: Tone;
  opacity?: number;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <circle
      cx={x}
      cy={y}
      r={r}
      fill={`url(#ll-g-${tone})`}
      opacity={opacity}
      className={className}
      style={style}
    />
  );
}

/** A four-point sparkle: the star of a title card. */
export function Sparkle({
  x,
  y,
  r = 6,
  fill = P.white,
  opacity,
  className,
  style,
}: {
  x: number;
  y: number;
  r?: number;
  fill?: string;
  opacity?: number;
  className?: string;
  style?: CSSProperties;
}) {
  const k = r2(r * 0.2);
  const d = `M${x} ${r2(y - r)}Q${r2(x + k)} ${r2(y - k)} ${r2(x + r)} ${y}Q${r2(x + k)} ${r2(y + k)} ${x} ${r2(y + r)}Q${r2(x - k)} ${r2(y + k)} ${r2(x - r)} ${y}Q${r2(x - k)} ${r2(y - k)} ${x} ${r2(y - r)}Z`;
  return <path d={d} fill={fill} opacity={opacity} className={className} style={style} />;
}

/**
 * A field of stars: round points of a few sizes, some of them twinkling,
 * and a few sparkles. Few and calm: a sky, not a swarm.
 */
export function StarField({
  seed,
  x = 0,
  y = 0,
  w,
  h,
  n,
  sparkles = 0,
  scale = 1,
  fill = P.white,
  twinkle = true,
}: {
  seed: number;
  x?: number;
  y?: number;
  w: number;
  h: number;
  n: number;
  sparkles?: number;
  scale?: number;
  fill?: string;
  twinkle?: boolean;
}) {
  const random = seeded(seed);
  const stars = Array.from({ length: n }, (_, i) => {
    const big = Math.pow(random(), 3);
    return {
      i,
      cx: r2(x + random() * w),
      cy: r2(y + random() * h),
      r: r2((0.8 + big * 2.2) * scale),
      o: r2(0.35 + big * 0.6),
      d: r2(random() * 3.6),
    };
  });
  const big = Array.from({ length: sparkles }, (_, i) => ({
    i,
    cx: r2(x + (0.08 + random() * 0.84) * w),
    cy: r2(y + (0.08 + random() * 0.84) * h),
    r: r2((5 + random() * 5) * scale),
    d: r2(random() * 3.6),
  }));
  return (
    <g fill={fill}>
      {stars.map((s) => (
        <circle
          key={s.i}
          cx={s.cx}
          cy={s.cy}
          r={s.r}
          fillOpacity={s.o}
          className={twinkle && s.i % 5 === 0 ? 'll-twinkle' : undefined}
          style={twinkle && s.i % 5 === 0 ? ({ '--d': `${s.d}s` } as CSSProperties) : undefined}
        />
      ))}
      {big.map((s) => (
        <Sparkle
          key={`s${s.i}`}
          x={s.cx}
          y={s.cy}
          r={s.r}
          fill={fill}
          className={twinkle ? 'll-twinkle' : undefined}
          style={twinkle ? ({ '--d': `${s.d}s` } as CSSProperties) : undefined}
        />
      ))}
    </g>
  );
}

/** A flash: a gold point with its sparkle and glow. The page's one accent. */
export function Flash({
  x,
  y,
  r = 4,
  className,
  style,
  opacity,
}: {
  x: number;
  y: number;
  r?: number;
  className?: string;
  style?: CSSProperties;
  opacity?: number;
}) {
  return (
    <g className={className} style={style} opacity={opacity}>
      <Glow x={x} y={y} r={r2(r * 5)} tone="gold" />
      <Sparkle x={x} y={y} r={r2(r * 2.6)} fill={P.cream} opacity={0.9} />
      <circle cx={x} cy={y} r={r} fill={P.gold} />
      <circle cx={x} cy={y} r={r2(r * 0.45)} fill={P.white} />
    </g>
  );
}

/**
 * An observatory: a round dome on a drum, its slit open and a telescope
 * looking out. `x`, `y` is the middle of its foot; `s` scales it (it is 120
 * wide and about 110 tall at 1). `tilt` leans the slit and the telescope, in
 * degrees from straight up. `tone` colours the dome, so three in a row are
 * three different observatories.
 */
export function Dome({
  x,
  y,
  s = 1,
  tilt = -20,
  tone = 'pale',
  lit = true,
  open = true,
}: {
  x: number;
  y: number;
  s?: number;
  tilt?: number;
  tone?: 'pale' | 'pink' | 'teal' | 'gold' | 'violet';
  lit?: boolean;
  open?: boolean;
}) {
  const tones = {
    pale: { light: P.pale, shade: P.lilac, drum: '#d9d0ff', drumShade: '#a797ee' },
    pink: { light: '#ffb3c9', shade: P.pink, drum: '#ffd3df', drumShade: '#f08fae' },
    teal: { light: '#9af0e2', shade: P.teal, drum: '#c9f7ef', drumShade: '#6fd6c7' },
    gold: { light: P.cream, shade: P.gold, drum: '#fff6dc', drumShade: '#f0c868' },
    violet: { light: P.lilac, shade: P.violet, drum: '#cfc4ff', drumShade: '#8f78ee' },
  }[tone];
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {/* The drum: its lit face, its shaded side, a door and a lit window. */}
      <path d="M-60 0V-40Q-60 -46 -54 -46H54Q60 -46 60 -40V0Z" fill={tones.drum} />
      <path d="M18 0V-46H54Q60 -46 60 -40V0Z" fill={tones.drumShade} />
      <path d="M-12 0V-22Q-12 -30 -4 -30H4Q12 -30 12 -22V0Z" fill={P.indigo} />
      <rect x={-46} y={-32} width={18} height={14} rx={4} fill={lit ? P.gold : P.indigo} />
      {lit && <Glow x={-37} y={-25} r={22} tone="gold" opacity={0.7} />}
      {/* The band the dome turns on. */}
      <rect x={-64} y={-52} width={128} height={10} rx={5} fill={P.violet} />
      {/* The dome, lit from the left. */}
      <g transform="translate(0 -50)">
        <path d="M-58 0A58 58 0 0 1 58 0Z" fill={tones.light} />
        <path d="M0 -58A58 58 0 0 1 58 0H20A40 58 0 0 0 0 -58Z" fill={tones.shade} />
        {open && (
          <g transform={`rotate(${tilt})`}>
            <path d="M-12 -4V-52Q-12 -57 -6 -57H6Q12 -57 12 -52V-4Z" fill={P.night} />
            <rect x={-7} y={-76} width={14} height={56} rx={5} fill={P.violet} />
            <rect x={-10} y={-82} width={20} height={12} rx={4} fill={P.gold} />
          </g>
        )}
      </g>
    </g>
  );
}

/**
 * A glass photographic plate: a pale rounded frame round a square of night
 * with its stars. `children` are drawn over the sky in the plate's own
 * units (0 to `w` across, 0 to `h` down from its top left), for flashes and
 * rings. `label` is the date on its tab.
 */
export function Plate({
  x,
  y,
  w,
  h = w,
  seed,
  stars = 22,
  frame = P.pale,
  sky = P.night,
  label,
  children,
}: {
  x: number;
  y: number;
  w: number;
  h?: number;
  seed: number;
  stars?: number;
  frame?: string;
  sky?: string;
  label?: string;
  children?: ReactNode;
}) {
  const edge = r2(Math.min(w, h) * 0.06);
  const fs = r2(Math.max(9, w * 0.085));
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect width={w} height={h} rx={r2(edge * 1.8)} fill={frame} />
      <rect
        x={edge}
        y={edge}
        width={r2(w - edge * 2)}
        height={r2(h - edge * 2)}
        rx={edge}
        fill={sky}
      />
      <StarField
        seed={seed}
        x={r2(edge * 1.8)}
        y={r2(edge * 1.8)}
        w={r2(w - edge * 3.6)}
        h={r2(h - edge * 3.6)}
        n={stars}
        scale={r2(Math.max(0.5, w / 260))}
        twinkle={false}
      />
      {children}
      {label && (
        <g transform={`translate(${r2(edge * 1.6)} ${r2(h - edge * 1.6 - fs * 1.7)})`}>
          <rect
            width={r2(label.length * fs * 0.58 + fs * 1.1)}
            height={r2(fs * 1.7)}
            rx={r2(fs * 0.45)}
            fill={P.cream}
          />
          <text
            x={r2(fs * 0.55)}
            y={r2(fs * 1.22)}
            fontSize={fs}
            fontWeight={700}
            fill="var(--ll-on-accent)"
            style={{ fontFamily: 'var(--ll-label)', letterSpacing: '0.06em' }}
          >
            {label}
          </text>
        </g>
      )}
    </g>
  );
}

/**
 * The Earth as a globe in an atlas: an indigo-blue sea ruled with parallels
 * and meridians, the lands round the Atlantic in pale outline (the
 * Americas, Greenland, Europe and Africa), its night side shaded and one
 * thin ring of air. `id` must be unique on the page (it names the clip that
 * keeps the map inside the disc). `shade` is which side is in night: the sun
 * is on the other.
 */
export function Earth({
  id,
  x,
  y,
  r,
  shade = 'right',
}: {
  id: string;
  x: number;
  y: number;
  r: number;
  shade?: 'left' | 'right' | 'none';
}) {
  const k = r / 100;
  return (
    <g transform={`translate(${x} ${y})`}>
      <defs>
        <clipPath id={id}>
          <circle r={r} />
        </clipPath>
      </defs>
      <circle
        r={r2(r * 1.12)}
        fill="none"
        stroke={P.cyan}
        strokeWidth={r2(r * 0.035)}
        opacity={0.45}
      />
      <circle r={r} fill={P.sea} />
      <g clipPath={`url(#${id})`}>
        <g transform={`scale(${r2(k)})`}>
          {/* The map's grid: the equator, two parallels and the meridians. */}
          <g fill="none" stroke={P.white} strokeWidth={2.4} opacity={0.22}>
            <path d="M-100 0H100M-71 -71H71M-71 71H71M0 -100V100" />
            <ellipse rx={50} ry={100} />
            <ellipse rx={87} ry={100} />
          </g>
          {/* The lands round the Atlantic. */}
          <g fill={P.pale}>
            <path d="M-78 -58C-70 -78 -44 -84 -22 -78C-8 -74 -6 -62 -16 -54C-24 -48 -30 -42 -30 -34C-30 -26 -36 -22 -40 -14C-44 -8 -40 0 -34 6L-40 10C-50 4 -56 -8 -58 -20C-62 -34 -76 -40 -78 -58Z" />
            <path d="M-36 12C-24 6 -10 12 -4 24C2 34 -2 46 -10 54C-16 64 -20 78 -24 88C-28 92 -32 88 -32 80C-34 62 -42 48 -44 34C-46 22 -44 16 -36 12Z" />
            <path d="M18 -26C30 -34 48 -32 60 -26C66 -16 74 -8 86 -6C84 6 74 10 70 16C68 34 60 48 52 60C46 68 40 66 38 56C36 42 32 30 28 20C18 20 8 12 8 0C8 -12 10 -20 18 -26Z" />
            <path d="M20 -64C30 -76 52 -76 66 -66C70 -56 64 -46 54 -44C46 -40 36 -36 28 -40C20 -44 16 -54 20 -64Z" />
            <path d="M-14 -90C-4 -98 10 -94 12 -86C12 -78 2 -74 -6 -78C-12 -80 -16 -84 -14 -90Z" />
          </g>
        </g>
        {shade !== 'none' && (
          <circle
            cx={r2(shade === 'right' ? r * 0.62 : -r * 0.62)}
            r={r2(r * 1.02)}
            fill={P.night}
            opacity={0.5}
          />
        )}
      </g>
    </g>
  );
}

/** Sputnik 1: a polished ball with four swept-back antennae. About 30 wide at 1. */
export function Sputnik({
  x,
  y,
  s = 1,
  rotate = 0,
}: {
  x: number;
  y: number;
  s?: number;
  rotate?: number;
}) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotate}) scale(${s})`}>
      <g fill="none" stroke={P.lilac} strokeWidth={2.6} strokeLinecap="round">
        <path d="M-6 -8L-58 -30" />
        <path d="M-9 -3L-66 -9" />
        <path d="M-9 3L-66 9" />
        <path d="M-6 8L-58 30" />
      </g>
      <circle r={15} fill={P.pale} />
      <path d="M0 -15A15 15 0 0 1 0 15A9 15 0 0 0 0 -15Z" fill={P.lilac} />
      <circle cx={-5} cy={-6} r={3.2} fill={P.white} />
    </g>
  );
}

/**
 * A ridge of hills from `x0` to `x1`, its crest near `y`, filled down to
 * `bottom`. Draw several, back to front, darker toward the front; the
 * front one in the page's ground colour runs into the page below.
 */
export function Ridge({
  seed,
  y,
  amp,
  fill,
  x0 = -1600,
  x1 = 2600,
  bottom = 2400,
  step = 220,
}: {
  seed: number;
  y: number;
  amp: number;
  fill: string;
  x0?: number;
  x1?: number;
  bottom?: number;
  step?: number;
}) {
  const random = seeded(seed);
  let d = `M${x0} ${bottom}V${r2(y)}`;
  let px = x0;
  let py = y;
  for (let x = x0 + step; x <= x1; x += step) {
    const ny = r2(y - random() * amp + amp * 0.4);
    const mx = r2((px + x) / 2);
    d += `Q${mx} ${r2(py - (random() - 0.3) * amp)} ${x} ${ny}`;
    px = x;
    py = ny;
  }
  d += `V${bottom}Z`;
  return <path d={d} fill={fill} />;
}

/**
 * A medal on its ribbon, for first, second or third place: gold, silver or
 * bronze, with the place's number on it. About 60 wide and 96 tall at 1,
 * hung from `x`, `y`.
 */
export function Medal({
  x,
  y,
  s = 1,
  place,
}: {
  x: number;
  y: number;
  s?: number;
  place: 1 | 2 | 3;
}) {
  const metal = {
    1: { face: P.gold, rim: P.goldDeep, ink: 'var(--ll-on-accent)' },
    2: { face: '#e4e0f5', rim: '#a9a1cf', ink: 'var(--ll-on-accent)' },
    3: { face: '#f0a070', rim: '#c46f43', ink: 'var(--ll-on-accent)' },
  }[place];
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-22 0H-4L8 46H-10Z" fill={P.pink} />
      <path d="M22 0H4L-8 46H10Z" fill={P.coral} />
      <circle cy={64} r={30} fill={metal.rim} />
      <circle cy={62} r={26} fill={metal.face} />
      <circle cx={-9} cy={52} r={5} fill={P.white} opacity={0.55} />
      <text
        y={74}
        textAnchor="middle"
        fontSize={34}
        fontWeight={800}
        fill={metal.ink}
        style={{ fontFamily: 'var(--ll-display)' }}
      >
        {place}
      </text>
    </g>
  );
}

/** A loupe: a ring of glass on a short handle. `x`, `y` is the middle of its lens. */
export function Loupe({
  x,
  y,
  r,
  rotate = 40,
  ring = P.pale,
  handle = P.coral,
  children,
}: {
  x: number;
  y: number;
  r: number;
  rotate?: number;
  ring?: string;
  handle?: string;
  /** What shows in the lens, drawn in the page's units, already clipped by the caller. */
  children?: ReactNode;
}) {
  const w = r2(r * 0.26);
  return (
    <g>
      <g transform={`translate(${x} ${y}) rotate(${rotate})`}>
        <rect
          x={r2(-w / 2)}
          y={r2(r * 0.96)}
          width={w}
          height={r2(r * 0.9)}
          rx={r2(w / 2)}
          fill={handle}
        />
      </g>
      <circle cx={x} cy={y} r={r} fill={P.white} opacity={0.1} />
      {children}
      <circle cx={x} cy={y} r={r} fill="none" stroke={ring} strokeWidth={r2(r * 0.16)} />
      <path
        d={`M${r2(x - r * 0.55)} ${r2(y - r * 0.3)}A${r2(r * 0.62)} ${r2(r * 0.62)} 0 0 1 ${r2(x - r * 0.1)} ${r2(y - r * 0.62)}`}
        fill="none"
        stroke={P.white}
        strokeWidth={r2(r * 0.07)}
        strokeLinecap="round"
        opacity={0.7}
      />
    </g>
  );
}
