import type { CSSProperties, ReactNode } from 'react';
import { cn } from '@/utils/styles';

/**
 * The page's small pictures: one for each item in the list (`ItemPicture`),
 * one for each step of the timeline (`TimelineIcon`), and the archive beside
 * "A sky we can never photograph again" (`ArchivePicture`). The row's
 * figures, which the reader can work, are in IdeaFigures.tsx and draw with
 * the same kit. None is a stock icon.
 *
 * They are drawn in the page's own line: the emulsion's blue-black for what
 * is there, and amber only for a flash, a point of light on one plate and
 * no other, and the light that finds one. Each is drawn complete; where
 * motion is welcome that part runs one slow loop (`ll-pic-*` in
 * lostlight.css). They carry no words, and the text beside each says what
 * it is, so they are hidden from assistive technology.
 */

export const INK = {
  fill: 'none',
  stroke: 'var(--ll-text)',
  strokeOpacity: 0.62,
  strokeWidth: 1.4,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;
export const FAINT = { ...INK, strokeOpacity: 0.24 } as const;
export const ACCENT = { ...INK, stroke: 'var(--ll-accent)', strokeOpacity: 1 } as const;
export const SECOND = { ...INK, stroke: 'var(--ll-ink-2)', strokeOpacity: 1 } as const;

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
        <radialGradient id="ll-glow">
          <stop offset="0" stopColor="var(--ll-accent)" stopOpacity="0.55" />
          <stop offset="1" stopColor="var(--ll-accent)" stopOpacity="0" />
        </radialGradient>
      </defs>
    </svg>
  );
}

const Glow = ({ x, y, r }: { x: number; y: number; r: number }) => (
  <circle cx={x} cy={y} r={r} fill="url(#ll-glow)" />
);

/* The kit ------------------------------------------------------------------ */

/** A small seeded generator, so every star field is the same on every render. */
function seeded(seed: number) {
  let a = seed;
  return () => {
    a = (a * 16807) % 2147483647;
    return (a - 1) / 2147483646;
  };
}

/** A field of stars, as dark points in a box: a plate's negative. */
export function Stars({
  seed,
  x,
  y,
  w,
  h,
  n,
  scale = 1,
  fill = 'var(--ll-text)',
}: {
  seed: number;
  x: number;
  y: number;
  w: number;
  h: number;
  n: number;
  scale?: number;
  fill?: string;
}) {
  const random = seeded(seed);
  return (
    <g fill={fill}>
      {Array.from({ length: n }, (_, i) => {
        const big = Math.pow(random(), 4);
        return (
          <circle
            key={i}
            cx={Math.round((x + random() * w) * 100) / 100}
            cy={Math.round((y + random() * h) * 100) / 100}
            r={Math.round((0.55 + big * 1.5) * scale * 100) / 100}
            fillOpacity={Math.round((0.28 + big * 0.5) * 100) / 100}
          />
        );
      })}
    </g>
  );
}

/** A flash: an amber point with its glow. */
export const Flash = ({
  x,
  y,
  r = 2.6,
  className,
  style,
}: {
  x: number;
  y: number;
  r?: number;
  className?: string;
  style?: CSSProperties;
}) => (
  <g className={className} style={style}>
    <Glow x={x} y={y} r={r * 4.2} />
    <circle cx={x} cy={y} r={r} fill="var(--ll-accent)" />
  </g>
);

/* Items -------------------------------------------------------------------- */

/* The night as a print shows it: a dark panel with pale stars. */
const NIGHT = 'var(--ll-text)';
const PALE = 'var(--ll-ground)';
const PAPER = 'var(--ll-sheet)';

/** A soft shadow on the table under an object. */
const Shadow = ({ x, y, rx }: { x: number; y: number; rx: number }) => (
  <ellipse cx={x} cy={y} rx={rx} ry={4} fill="var(--ll-text)" fillOpacity={0.08} />
);

/** A patch of night sky: a dark panel with pale stars. */
function Night({
  seed,
  x,
  y,
  w,
  h,
  n,
  rx = 1.5,
  scale = 0.8,
}: {
  seed: number;
  x: number;
  y: number;
  w: number;
  h: number;
  n: number;
  rx?: number;
  scale?: number;
}) {
  return (
    <>
      <rect x={x} y={y} width={w} height={h} rx={rx} fill={NIGHT} />
      <Stars seed={seed} x={x + 2} y={y + 2} w={w - 4} h={h - 4} n={n} scale={scale} fill={PALE} />
    </>
  );
}

/* A globe: the open web, where anyone can reach what is put there. */
function Globe({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r} {...INK} fill={PAPER} />
      <ellipse cx={x} cy={y} rx={r * 0.45} ry={r} {...FAINT} strokeOpacity={0.5} />
      <path
        d={`M${x - r} ${y}H${x + r}M${x - r * 0.86} ${y - r * 0.5}H${x + r * 0.86}M${x - r * 0.86} ${y + r * 0.5}H${x + r * 0.86}M${x} ${y - r}V${y + r}`}
        {...FAINT}
        strokeOpacity={0.5}
      />
    </g>
  );
}

/* A small arrow's head, pointing along the angle `a` (degrees) at x, y. */
const Head = ({ x, y, a = 0 }: { x: number; y: number; a?: number }) => (
  <path
    d={`M${x - 4} ${y - 3}L${x} ${y}L${x - 4} ${y + 3}`}
    {...INK}
    strokeOpacity={0.5}
    transform={a ? `rotate(${a} ${x} ${y})` : undefined}
  />
);

/* 1. Scan a collection, and make the images public: a plate on the
   scanner's glass with the light passing under it; its image joining the
   others in an online archive, the newest still coming in; and the archive
   open to the world. */
function ScanCollection() {
  const thumbs = [0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => ({ r, c })));
  return (
    <Frame>
      <Shadow x={60} y={108} rx={52} />
      <Shadow x={168} y={110} rx={46} />
      {/* The scanner: its lid propped open, its body, its glass, the plate. */}
      <path d="M14 66L22 32H100L96 66Z" {...INK} strokeOpacity={0.5} fill="var(--ll-ground-2)" />
      <path d="M8 84H94V100Q94 104 90 104H12Q8 104 8 100Z" {...INK} fill="var(--ll-ground-2)" />
      <path d="M8 84L22 66H108L94 84Z" {...INK} fill={PAPER} />
      <path d="M94 84L108 66V88L94 104Z" {...INK} fill="var(--ll-ground-2)" />
      <path d="M17 82L28 69H100L89 82Z" fill={NIGHT} fillOpacity={0.86} />
      <path d="M34 80L42 71H86L78 80Z" fill={PAPER} fillOpacity={0.92} />
      <g fill="var(--ll-text)" fillOpacity={0.6}>
        {[
          [48, 74],
          [56, 77],
          [62, 73],
          [70, 76],
          [76, 73],
          [52, 78],
        ].map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r={0.9} />
        ))}
      </g>
      <circle cx={84} cy={95} r={2} fill="var(--ll-mark)" />
      <g className="ll-pic-slide" style={travel(60)}>
        <path d="M22 83L34 68" stroke="var(--ll-accent)" strokeOpacity={0.2} strokeWidth={9} />
        <path d="M22 83L34 68" {...ACCENT} strokeWidth={2.2} />
      </g>
      {/* The scan going up to the archive. */}
      <path d="M104 58Q112 44 124 44" {...FAINT} strokeOpacity={0.5} strokeDasharray="2 3" />
      <Head x={125} y={44} />
      {/* The archive online: a browser window of plate images. */}
      <rect x={128} y={14} width={82} height={90} rx={4} {...INK} fill={PAPER} />
      <path d="M128 25H210" {...INK} strokeOpacity={0.35} />
      {[134, 139, 144].map((x) => (
        <circle key={x} cx={x} cy={19.5} r={1.4} fill="var(--ll-ink-2)" />
      ))}
      {thumbs.map(({ r, c }, i) => {
        const x = 134 + c * 25;
        const y = 31 + r * 24;
        const newest = i === thumbs.length - 1;
        return (
          <g key={i} className={newest ? 'll-pic-blink' : undefined}>
            <Night seed={40 + i} x={x} y={y} w={21} h={19} n={7} rx={1} scale={0.6} />
          </g>
        );
      })}
      {/* Out to anyone, anywhere. */}
      <path d="M212 60H228" {...FAINT} strokeOpacity={0.5} strokeDasharray="2 3" />
      <Head x={230} y={60} />
      <Globe x={252} y={60} r={18} />
      {[
        [252, 30],
        [276, 80],
        [232, 92],
      ].map(([x, y], i) => (
        <circle
          key={i}
          cx={x}
          cy={y}
          r={2.2}
          fill="var(--ll-mark)"
          className="ll-pic-blink"
          style={turn(i)}
        />
      ))}
    </Frame>
  );
}

/* 2. Find the points that appear once: two plates of one field in their
   holders, labelled; on the first an empty ring where the point would be,
   on the second the point, ringed, and a loupe over it. */
function FindOnce() {
  const plates = [
    { x: 30, seed: 7 },
    { x: 146, seed: 7 },
  ];
  return (
    <Frame>
      <Shadow x={78} y={112} rx={52} />
      <Shadow x={194} y={112} rx={52} />
      {plates.map(({ x, seed }, i) => (
        <g key={x}>
          {/* The holder, its label, and the plate's sky. */}
          <rect x={x} y={10} width={100} height={98} rx={3} {...INK} fill={PAPER} />
          <rect
            x={x + 6}
            y={15}
            width={34}
            height={7}
            rx={1}
            fill="var(--ll-mark)"
            fillOpacity={i ? 0.5 : 0.3}
          />
          <path d={`M${x + 70} 18.5H${x + 94}`} {...FAINT} strokeOpacity={0.4} />
          <Night seed={seed} x={x + 6} y={26} w={88} h={76} n={34} scale={0.85} />
        </g>
      ))}
      {/* Where it would be on the first plate: nothing. */}
      <circle
        cx={100}
        cy={56}
        r={8}
        stroke={PALE}
        strokeOpacity={0.5}
        strokeWidth={1.2}
        fill="none"
        strokeDasharray="2 3"
      />
      {/* On the second: the point, and the ring round it. */}
      <Flash x={216} y={56} r={2.2} className="ll-pic-pulse" />
      <circle
        className="ll-pic-draw"
        pathLength={1}
        cx={216}
        cy={56}
        r={8}
        {...ACCENT}
        strokeWidth={1.6}
      />
      {/* A loupe resting by it. */}
      <g transform="rotate(-30 244 86)">
        <rect x={238} y={92} width={12} height={24} rx={3} fill="var(--ll-ink-2)" />
        <circle
          cx={244}
          cy={80}
          r={13}
          {...INK}
          fill={PALE}
          fillOpacity={0.18}
          strokeWidth={3}
          strokeOpacity={0.75}
        />
      </g>
    </Frame>
  );
}

/* A label inside a picture, typewritten, as on a plate's envelope. */
const Tag = ({ x, y, children }: { x: number; y: number; children: string }) => (
  <text
    x={x}
    y={y}
    fontSize={8}
    letterSpacing={0.6}
    fill="var(--ll-text)"
    fillOpacity={0.75}
    style={{ fontFamily: 'var(--ll-label)' }}
  >
    {children}
  </text>
);

/* 3. Publish everything openly: the team's three things, fanned (the
   transient catalogue, the code, the paper with its flash), going two ways:
   up to arXiv, where anyone can read them, and in an envelope to a journal,
   for peer review. */
function PublishOpenly() {
  const rows = [30, 36, 42, 48, 54];
  return (
    <Frame>
      <Shadow x={50} y={112} rx={42} />
      {/* The catalogue: a table, one row the flash. */}
      <g transform="rotate(-9 34 62)">
        <rect
          x={10}
          y={22}
          width={48}
          height={64}
          rx={2}
          {...INK}
          strokeOpacity={0.45}
          fill={PAPER}
        />
        <rect x={15} y={26} width={38} height={5} rx={1} fill="var(--ll-mark)" fillOpacity={0.45} />
        {rows.map((y, i) => (
          <g key={y}>
            {i === 2 && (
              <rect
                x={14}
                y={y + 3}
                width={40}
                height={6}
                fill="var(--ll-accent)"
                fillOpacity={0.14}
              />
            )}
            <path
              d={`M17 ${y + 6}H27M31 ${y + 6}H41M45 ${y + 6}H51`}
              {...FAINT}
              strokeOpacity={0.45}
            />
          </g>
        ))}
      </g>
      {/* The code. */}
      <g transform="rotate(6 64 60)">
        <rect
          x={40}
          y={24}
          width={48}
          height={64}
          rx={2}
          {...INK}
          strokeOpacity={0.45}
          fill={PAPER}
        />
        <path d="M46 34l-3 4 3 4M54 34l3 4-3 4" {...INK} strokeOpacity={0.6} />
        <path
          d="M46 50H64M50 56H76M50 62H70M46 68H58M50 74H80"
          stroke="var(--ll-mark)"
          strokeOpacity={0.55}
          strokeWidth={1.4}
          strokeLinecap="round"
        />
      </g>
      {/* The paper, in front: a title, its figure with the flash, its text. */}
      <rect x={22} y={40} width={50} height={68} rx={2} {...INK} fill={PAPER} />
      <path d="M28 47H62M28 52H52" {...INK} strokeOpacity={0.5} />
      <Night seed={31} x={28} y={57} w={38} h={26} n={14} />
      <Flash x={55} y={66} r={1.7} />
      <circle cx={55} cy={66} r={5.5} {...ACCENT} strokeWidth={1.2} />
      <path d="M28 89H66M28 94H60M28 99H64" {...FAINT} strokeOpacity={0.34} />

      {/* Up to arXiv: the preprint, posted where anyone can read it. */}
      <path d="M90 42Q104 26 122 28" {...FAINT} strokeOpacity={0.55} strokeDasharray="2 3" />
      <Head x={124} y={28} a={4} />
      <rect x={128} y={8} width={88} height={46} rx={4} {...INK} fill="var(--ll-ground-2)" />
      <Tag x={134} y={19}>
        arXiv
      </Tag>
      {[0, 1, 2].map((k) => (
        <g key={k} className="ll-pic-blink" style={turn(k)}>
          <rect
            x={136 + k * 25}
            y={24}
            width={20}
            height={25}
            rx={1.2}
            {...INK}
            strokeOpacity={0.5}
            fill={PAPER}
          />
          <path
            d={`M${139 + k * 25} 29H${152 + k * 25}M${139 + k * 25} 33H${149 + k * 25}M${139 + k * 25} 37H${153 + k * 25}M${139 + k * 25} 41H${150 + k * 25}`}
            {...FAINT}
            strokeOpacity={0.45}
          />
        </g>
      ))}
      <Globe x={250} y={31} r={15} />
      <path d="M218 31H232" {...FAINT} strokeOpacity={0.55} strokeDasharray="2 3" />

      {/* And to a journal, for peer review. */}
      <path d="M90 84Q104 92 118 88" {...FAINT} strokeOpacity={0.55} strokeDasharray="2 3" />
      <g className="ll-pic-slide" style={travel(52, -2)}>
        <rect x={120} y={78} width={30} height={20} rx={1.5} {...INK} fill={PAPER} />
        <path d="M120 79L135 90L150 79" {...INK} strokeOpacity={0.5} />
      </g>
      <path d="M154 89H198" {...FAINT} strokeOpacity={0.35} strokeDasharray="2 3" />
      <Head x={200} y={89} />
      <rect
        x={204}
        y={64}
        width={62}
        height={50}
        rx={3}
        {...INK}
        fill="var(--ll-mark)"
        fillOpacity={0.16}
      />
      <rect x={204} y={64} width={7} height={50} fill="var(--ll-mark)" fillOpacity={0.35} />
      <Tag x={216} y={76}>
        JOURNAL
      </Tag>
      <path d="M216 84H252M216 89H244" {...FAINT} strokeOpacity={0.45} />
      {/* The reviewers' tick. */}
      <circle cx={250} cy={102} r={7} {...INK} strokeOpacity={0.55} fill={PAPER} />
      <path
        className="ll-pic-draw"
        pathLength={1}
        d="M246.5 102L249 104.5L254 99"
        stroke="var(--ll-mark)"
        strokeWidth={1.6}
        fill="none"
      />
    </Frame>
  );
}

/* A small observatory: a dome on its drum, the slit open. */
function Dome({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <rect x={x - 7} y={y} width={14} height={7} fill="var(--ll-ink-2)" />
      <path d={`M${x - 8} ${y}A8 8 0 0 1 ${x + 8} ${y}Z`} fill="var(--ll-ink-2)" />
      <path d={`M${x + 1} ${y - 7.5}L${x + 4} ${y - 6.5}L${x + 3} ${y}H${x}Z`} fill={NIGHT} />
    </g>
  );
}

/* 4. Compare with other observatories: three observatories' results, each
   a small chart of flashes; set together on one chart they share a dip (a
   common pattern) and one runs high near the end (an effect of that
   observatory alone), which is ringed. */
function CompareObservatories() {
  /* Three series of the same quantity: alike, with a shared dip, and the
     third with a bump of its own. */
  const series = [
    [30, 32, 29, 31, 14, 12, 28, 31, 30, 29],
    [27, 29, 30, 28, 13, 15, 30, 28, 29, 31],
    [31, 28, 30, 30, 15, 13, 29, 30, 44, 42],
  ];
  const colours = ['var(--ll-text)', 'var(--ll-ink-2)', 'var(--ll-mark)'];
  const line = (s: number[], x0: number, w: number, base: number, k: number) =>
    s
      .map((v, i) => `${i ? 'L' : 'M'}${r(x0 + (i * w) / (s.length - 1))} ${r(base - v * k)}`)
      .join('');
  const r = (n: number) => Math.round(n * 100) / 100;
  return (
    <Frame>
      {series.map((s, i) => {
        const y = 8 + i * 38;
        return (
          <g key={i}>
            <rect
              x={6}
              y={y}
              width={92}
              height={32}
              rx={3}
              {...INK}
              strokeOpacity={0.45}
              fill={PAPER}
            />
            <Dome x={18} y={y + 19} />
            <path d={`M30 ${y + 27}H92`} {...FAINT} strokeOpacity={0.4} />
            <path
              d={line(s, 32, 58, y + 27, 0.45)}
              fill="none"
              stroke={colours[i]}
              strokeWidth={1.4}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
            <path
              d={`M100 ${y + 16}Q${112 + i * 2} ${y + 16} 124 ${44 + i * 22}`}
              {...FAINT}
              strokeOpacity={0.5}
              strokeDasharray="2 3"
            />
          </g>
        );
      })}
      {/* The three, on one chart. */}
      <rect x={126} y={8} width={148} height={108} rx={4} {...INK} fill={PAPER} />
      <path d="M138 100H266M138 100V18" {...INK} strokeOpacity={0.45} />
      {/* The dip they share. */}
      <rect x={187} y={18} width={30} height={82} fill="var(--ll-mark)" fillOpacity={0.1} />
      {series.map((s, i) => (
        <path
          key={i}
          className="ll-pic-draw"
          style={turn(i)}
          pathLength={1}
          d={line(s, 142, 120, 96, 1.6)}
          fill="none"
          stroke={colours[i]}
          strokeWidth={1.8}
          strokeLinejoin="round"
        />
      ))}
      {/* What one observatory shows alone. */}
      <ellipse
        cx={250}
        cy={30}
        rx={16}
        ry={10}
        fill="none"
        stroke="var(--ll-mark)"
        strokeWidth={1.3}
        strokeDasharray="2.5 2.5"
      />
    </Frame>
  );
}

/* 5. Repeat the published analyses: the printed paper with its figure, a
   histogram; your own plates; and a laptop where the same histogram comes
   out of them, the paper's curve drawn over it again. */
function RepeatAnalyses() {
  const bars = [10, 18, 30, 24, 14, 20, 34, 26, 12];
  /* A smooth line over the tops of a histogram's bars. */
  const over = (x0: number, step: number, base: number, k: number) => {
    const p = bars.map((h, i) => [x0 + i * step, base - h * k - 3] as const);
    let d = `M${p[0][0]} ${p[0][1]}`;
    for (let i = 1; i < p.length - 1; i++) {
      d += `Q${p[i][0]} ${p[i][1]} ${(p[i][0] + p[i + 1][0]) / 2} ${(p[i][1] + p[i + 1][1]) / 2}`;
    }
    return `${d}L${p[p.length - 1][0]} ${p[p.length - 1][1]}`;
  };
  return (
    <Frame>
      <Shadow x={64} y={110} rx={44} />
      <Shadow x={196} y={109} rx={78} />
      {/* The paper. */}
      <g transform="rotate(-5 64 62)">
        <path d="M28 14H90L102 26V108H28Z" {...INK} fill={PAPER} />
        <path d="M90 14V26H102" {...INK} />
        <path d="M36 22H80M36 27.5H70" {...INK} strokeOpacity={0.5} />
        <rect x={36} y={35} width={58} height={40} rx={1} {...FAINT} />
        {bars.map((h, i) => (
          <rect
            key={i}
            x={40 + i * 6}
            y={71 - h}
            width={4.4}
            height={h}
            fill="var(--ll-mark)"
            fillOpacity={0.55}
          />
        ))}
        <path d="M40 71H94" {...INK} strokeOpacity={0.5} />
        <path d={over(42.2, 6, 71, 1)} {...INK} strokeOpacity={0.7} />
        <path d="M36 82H94M36 87H88M36 92H92M36 97H80" {...FAINT} strokeOpacity={0.34} />
      </g>
      {/* Your own plates, in a stack. */}
      {[0, 1, 2].map((k) => (
        <g key={k}>
          <path
            d={`M${112 + k * 2} ${100 - k * 5}L${122 + k * 2} ${90 - k * 5}H${146 + k * 2}L${136 + k * 2} ${100 - k * 5}Z`}
            {...INK}
            strokeOpacity={0.5}
            fill={k === 2 ? NIGHT : PAPER}
          />
        </g>
      ))}
      <circle cx={130} cy={85} r={0.8} fill={PALE} />
      <circle cx={136} cy={83} r={0.6} fill={PALE} />
      <circle cx={141} cy={82} r={1.2} fill="var(--ll-accent)" />
      {/* The laptop: its screen, its keyboard. */}
      <rect x={150} y={16} width={104} height={74} rx={5} {...INK} fill={NIGHT} />
      <rect x={155} y={21} width={94} height={64} rx={1.5} fill="#000" fillOpacity={0.25} />
      <path
        d="M142 90H262L270 101Q271 104 268 104H136Q133 104 134 101Z"
        {...INK}
        fill="var(--ll-ground-2)"
      />
      <path d="M150 95H254M152 99H252" {...FAINT} strokeOpacity={0.3} strokeDasharray="3 2" />
      {/* On screen: the same histogram, from your plates... */}
      {bars.map((h, i) => (
        <rect
          key={i}
          x={166 + i * 9}
          y={76 - h * 1.25}
          width={6.4}
          height={h * 1.25}
          fill={PALE}
          fillOpacity={0.3}
        />
      ))}
      <path d="M163 76H247M163 76V28" stroke={PALE} strokeOpacity={0.4} strokeWidth={0.8} />
      {/* ...and the paper's curve, drawn over it again. */}
      <path
        className="ll-pic-draw"
        pathLength={1}
        d={over(169.2, 9, 76, 1.25)}
        {...ACCENT}
        strokeWidth={1.7}
      />
    </Frame>
  );
}

/* 6. Add your findings to the project: the project's shared atlas of the
   sky, plate by plate from many observatories, each flash found so far
   lighting in turn; one place still empty, and your plate going in. */
function AddFindings() {
  const cols = 7;
  const size = 21;
  const gap = 3;
  const x0 = 42;
  const y0 = 24;
  const slot = { c: 5, r: 0 };
  const flashes: Record<string, [number, number]> = {
    '0-2': [6, 8],
    '1-1': [14, 12],
    '2-0': [10, 6],
    '3-1': [8, 14],
    '4-2': [15, 9],
    '6-1': [7, 7],
  };
  const tile = (c: number, r: number) => ({ x: x0 + c * (size + gap), y: y0 + r * (size + gap) });
  const into = tile(slot.c, slot.r);
  const rest = { x: 238, y: 52 };
  return (
    <Frame>
      <Shadow x={130} y={110} rx={96} />
      {/* The atlas: a board of plates in rows, with a header. */}
      <rect
        x={34}
        y={12}
        width={184}
        height={96}
        rx={4}
        {...INK}
        strokeOpacity={0.5}
        fill="var(--ll-ground-2)"
      />
      <path d="M42 18H92" {...INK} strokeOpacity={0.45} />
      <path d="M180 18H210" {...FAINT} strokeOpacity={0.4} />
      {Array.from({ length: cols * 3 }, (_, k) => {
        const c = k % cols;
        const r = Math.floor(k / cols);
        const { x, y } = tile(c, r);
        if (c === slot.c && r === slot.r) {
          return (
            <rect
              key={k}
              x={x}
              y={y}
              width={size}
              height={size}
              rx={1.5}
              {...FAINT}
              strokeDasharray="2 2.5"
            />
          );
        }
        const f = flashes[`${c}-${r}`];
        return (
          <g key={k}>
            <Night seed={200 + k} x={x} y={y} w={size} h={size} n={6} scale={0.6} />
            {/* Each observatory's plates carry its own edge. */}
            <rect
              x={x}
              y={y + size - 2}
              width={size}
              height={2}
              fill={(c + r) % 3 ? 'var(--ll-ink-2)' : 'var(--ll-mark)'}
              fillOpacity={0.9}
            />
            {f && (
              <Flash
                x={x + f[0]}
                y={y + f[1]}
                r={1.5}
                className="ll-pic-blink"
                style={turn(Object.keys(flashes).indexOf(`${c}-${r}`))}
              />
            )}
          </g>
        );
      })}
      {/* Your plate, going into its place. */}
      <g className="ll-pic-slide" style={travel(into.x - rest.x, into.y - rest.y)}>
        <rect
          x={rest.x - 1.5}
          y={rest.y - 1.5}
          width={size + 3}
          height={size + 3}
          rx={2.5}
          {...INK}
          strokeOpacity={0.5}
          fill={PAPER}
        />
        <Night seed={1950} x={rest.x} y={rest.y} w={size} h={size} n={6} scale={0.6} />
        <Flash x={rest.x + 11} y={rest.y + 10} r={1.6} />
      </g>
    </Frame>
  );
}

/** The picture for item `n` of the list. */
export function ItemPicture({ n }: { n: number }) {
  switch (n) {
    case 1:
      return <ScanCollection />;
    case 2:
      return <FindOnce />;
    case 3:
      return <PublishOpenly />;
    case 4:
      return <CompareObservatories />;
    case 5:
      return <RepeatAnalyses />;
    default:
      return <AddFindings />;
  }
}

/* The archive ------------------------------------------------------------- */

/**
 * Beside "A sky we can never photograph again": an archive drawer pulled
 * out, full of plates in paper envelopes, one faded and spotted with mould,
 * one cracked through its glass, and one gap. The plate from the gap is
 * lifted up in front of the window: its 1950 sky clean but for one flash,
 * while the sky through the window tonight is crossed by satellite trails.
 */
export function ArchivePicture() {
  const lift = 7;
  const sleeves = Array.from({ length: 17 }, (_, i) => ({
    x: 24 + i * 15.6,
    top: 128 + ((i * 37) % 7) * 1.8,
  }));
  const gap = sleeves[lift];
  const trails = ['M200 32L340 70', 'M204 104L340 80', 'M246 12L294 112'];
  const base = 206;
  return (
    <svg viewBox="0 0 360 260" aria-hidden className="block h-auto w-full">
      {/* The window, and tonight's sky through it, crossed by satellites. */}
      <rect x={186} y={2} width={166} height={120} rx={4} fill={PAPER} />
      <rect x={186} y={2} width={166} height={120} rx={4} {...INK} strokeOpacity={0.4} />
      <Night seed={2024} x={194} y={10} w={150} h={104} n={50} rx={1} scale={0.8} />
      {trails.map((d, i) => (
        <path
          key={d}
          d={d}
          className="ll-pic-draw"
          style={turn(i)}
          pathLength={1}
          stroke={PALE}
          strokeOpacity={0.85}
          strokeWidth={1.3}
          fill="none"
        />
      ))}
      <path d="M269 10V114M194 62H344" stroke={PAPER} strokeWidth={5} />

      <Shadow x={160} y={252} rx={150} />
      {/* The drawer's inside, seen from above. */}
      <path
        d={`M10 ${base}L26 ${base - 22}H290L306 ${base}Z`}
        fill="var(--ll-text)"
        fillOpacity={0.16}
      />
      {/* The plates standing in their envelopes. */}
      {sleeves.map(({ x, top }, i) => {
        const height = base - top;
        if (i === lift) {
          return (
            <rect
              key={x}
              x={x}
              y={top + 12}
              width={13}
              height={height - 12}
              rx={1.5}
              {...FAINT}
              strokeDasharray="2 3"
            />
          );
        }
        const faded = i === 3;
        const cracked = i === 1;
        return (
          <g key={x}>
            {cracked && (
              <>
                <rect x={x + 1} y={top - 14} width={11} height={18} rx={0.5} fill={NIGHT} />
                <path
                  d={`M${x + 2} ${top - 12}L${x + 6} ${top - 6}L${x + 4} ${top - 2}L${x + 10} ${top + 2}`}
                  stroke={PALE}
                  strokeWidth={1}
                  fill="none"
                />
              </>
            )}
            <rect
              x={x}
              y={top}
              width={13}
              height={height}
              rx={1.5}
              fill={PAPER}
              fillOpacity={faded ? 0.55 : 1}
            />
            <rect
              x={x}
              y={top}
              width={13}
              height={height}
              rx={1.5}
              {...INK}
              strokeOpacity={faded ? 0.25 : 0.45}
              strokeWidth={1}
            />
            <rect
              x={x + 2.5}
              y={top + 5}
              width={8}
              height={4}
              rx={0.5}
              fill="var(--ll-ink-2)"
              fillOpacity={faded ? 0.25 : 0.5}
            />
            {faded &&
              [
                [4, 18, 2],
                [9, 24, 1.3],
                [5, 33, 2.4],
                [9, 41, 1.5],
                [4, 50, 1.1],
              ].map(([dx, dy, r]) => (
                <circle
                  key={`${dx}-${dy}`}
                  cx={x + dx}
                  cy={top + dy}
                  r={r}
                  fill="var(--ll-ink-2)"
                  fillOpacity={0.6}
                />
              ))}
          </g>
        );
      })}
      {/* The drawer's front, with its label holder and pull. */}
      <rect x={10} y={base - 6} width={296} height={50} rx={3} fill="var(--ll-ink-2)" />
      <rect x={10} y={base - 6} width={296} height={8} rx={2} fill={PALE} fillOpacity={0.35} />
      <rect x={10} y={base - 6} width={296} height={50} rx={3} {...INK} strokeOpacity={0.6} />
      <rect x={136} y={base + 8} width={44} height={15} rx={1.5} fill={PAPER} />
      <rect x={136} y={base + 8} width={44} height={15} rx={1.5} {...INK} strokeOpacity={0.6} />
      <path d={`M142 ${base + 15.5}H174`} {...INK} strokeOpacity={0.45} strokeWidth={1} />
      <path
        d={`M144 ${base + 31}Q158 ${base + 39} 172 ${base + 31}`}
        stroke="var(--ll-text)"
        strokeOpacity={0.7}
        strokeWidth={3}
        strokeLinecap="round"
        fill="none"
      />

      {/* The plate from the gap, lifted up to the window: its 1950 sky clean
          but for one flash. */}
      <path
        d={`M${gap.x + 6.5} ${gap.top + 10}C${gap.x + 6} 122 112 128 118 124`}
        {...ACCENT}
        strokeOpacity={0.7}
        strokeDasharray="2 3"
      />
      <g className="ll-pic-drift">
        <g transform="rotate(-6 120 62)">
          <rect x={52} y={6} width={136} height={112} rx={3} fill={PAPER} />
          <rect x={52} y={6} width={136} height={112} rx={3} {...INK} strokeOpacity={0.5} />
          <Night seed={1950} x={61} y={15} w={118} h={84} n={48} rx={1} scale={0.8} />
          <Flash x={146} y={44} r={3} className="ll-pic-blink" style={turn(1)} />
          <circle cx={146} cy={44} r={10} {...ACCENT} strokeWidth={1.3} />
          <rect
            x={61}
            y={104}
            width={40}
            height={7}
            rx={1}
            fill="var(--ll-mark)"
            fillOpacity={0.8}
          />
          <path d="M108 107.5H176" {...INK} strokeOpacity={0.3} strokeWidth={1} />
        </g>
      </g>
    </svg>
  );
}

/* The timeline ------------------------------------------------------------- */

const LINE = { ...INK, strokeWidth: 1.6 } as const;
const MARK = { ...LINE, stroke: 'var(--ll-mark)', strokeOpacity: 1, strokeWidth: 2.2 } as const;

/**
 * The picture for step `step` (0 to 3) of the timeline: a pre-registration
 * sent, commented on by reviewers, the plates examined, and a prize. The
 * mark colour lights on each in turn along the track.
 */
export function TimelineIcon({ step, className }: { step: number; className?: string }) {
  const lit = { className: 'll-pic-blink', style: turn(step) };
  const sheet = 'M12 12H38Q41 12 41 15V49Q41 52 38 52H12Q9 52 9 49V15Q9 12 12 12Z';
  const pictures = [
    // Sent: a sheet with its lines, and an arrow up and out.
    <g key="sent">
      <path d={sheet} {...LINE} />
      <path d="M16 22H34M16 29H34M16 36H27" {...LINE} strokeOpacity={0.34} />
      <path {...lit} d="M53 40V14M46 21L53 14L60 21" {...MARK} />
    </g>,
    // Feedback: the sheet, and a reviewer's note beside it.
    <g key="feedback">
      <path d="M6 16H30Q33 16 33 19V53Q33 56 30 56H6Q3 56 3 53V19Q3 16 6 16Z" {...LINE} />
      <path d="M9 26H27M9 33H27M9 40H20" {...LINE} strokeOpacity={0.34} />
      <g {...lit}>
        <path
          d="M30 6H56Q60 6 60 10V28Q60 32 56 32H44L37 39V32H30Q26 32 26 28V10Q26 6 30 6Z"
          {...MARK}
          fill="var(--ll-ground)"
        />
        <path d="M33 15H53M33 22H46" {...MARK} strokeWidth={1.8} />
      </g>
    </g>,
    // The work: a plate, and a loupe over a point on it.
    <g key="work">
      <rect x={6} y={8} width={38} height={38} rx={2} {...LINE} />
      <g fill="var(--ll-text)" fillOpacity={0.5}>
        <circle cx={14} cy={16} r={1} />
        <circle cx={24} cy={13} r={0.9} />
        <circle cx={12} cy={30} r={1.1} />
        <circle cx={22} cy={38} r={0.9} />
        <circle cx={34} cy={16} r={1} />
      </g>
      <circle cx={38} cy={36} r={12} {...LINE} fill="var(--ll-ground)" />
      <path d="M47 45L57 55" {...LINE} strokeWidth={4} />
      <circle {...lit} cx={38} cy={36} r={3} fill="var(--ll-mark)" />
    </g>,
    // Awards: a medal on its ribbon.
    <g key="award">
      <path d="M20 6L28 28M44 6L36 28" {...LINE} />
      <path d="M26 6L32 22L38 6" {...LINE} strokeOpacity={0.4} />
      <circle cx={32} cy={40} r={14} {...LINE} />
      <circle {...lit} cx={32} cy={40} r={8} {...MARK} />
    </g>,
  ];
  return (
    <svg viewBox="0 0 64 64" aria-hidden className={cn('block', className)}>
      {pictures[step] ?? pictures[pictures.length - 1]}
    </svg>
  );
}
