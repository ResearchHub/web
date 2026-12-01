import type { CSSProperties, ReactNode } from 'react';
import { cn } from '@/utils/styles';

/**
 * The page's small pictures: one for each idea in the row (`IdeaIcon`), one
 * for each item in the list (`ItemPicture`), one for each step of the
 * timeline (`TimelineIcon`), and the archive drawer beside "A sky we can
 * never photograph again" (`ArchivePicture`). None is shared, and none is a
 * stock icon.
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
function Stars({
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
            cx={x + random() * w}
            cy={y + random() * h}
            r={(0.55 + big * 1.5) * scale}
            fillOpacity={0.28 + big * 0.5}
          />
        );
      })}
    </g>
  );
}

/** A flash: an amber point with its glow. */
const Flash = ({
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

/* 1. Scan a collection: plates in their sleeves waiting, one on the
   scanner's glass with the light passing under it, and its sky coming up on
   the screen beside it. */
function ScanCollection() {
  return (
    <Frame>
      <Shadow x={104} y={108} rx={88} />
      <Shadow x={226} y={108} rx={30} />
      {/* The plates still to scan, standing in their paper sleeves. */}
      {[0, 1, 2, 3].map((k) => (
        <g key={k}>
          <rect
            x={16 + k * 7}
            y={56 + k * 2}
            width={18}
            height={48 - k * 2}
            rx={1.5}
            {...INK}
            strokeOpacity={0.45}
            fill={k % 2 ? 'var(--ll-ground-2)' : PAPER}
          />
          <path d={`M${19 + k * 7} ${62 + k * 2}H${30 + k * 7}`} {...FAINT} strokeOpacity={0.4} />
        </g>
      ))}
      {/* The scanner: its body, its lid propped open behind, its glass. */}
      <path d="M74 58L84 20H198L192 58Z" {...INK} strokeOpacity={0.5} fill="var(--ll-ground-2)" />
      <path d="M80 54L88 25H193L188 54Z" fill="var(--ll-text)" fillOpacity={0.06} />
      <path
        d="M52 80H170V100Q170 104 166 104H56Q52 104 52 100Z"
        {...INK}
        fill="var(--ll-ground-2)"
      />
      <path d="M52 80L74 58H192L170 80Z" {...INK} fill={PAPER} />
      <path d="M170 80L192 58V84L170 104Z" {...INK} fill="var(--ll-ground-2)" />
      <path d="M62 78L80 61H184L166 78Z" fill={NIGHT} fillOpacity={0.86} />
      <circle cx={160} cy={92} r={2.2} fill="var(--ll-mark)" />
      <path d="M62 92H100" {...FAINT} strokeOpacity={0.4} />
      {/* The plate on the glass: pale emulsion with its stars. */}
      <path d="M84 75L96 64H154L142 75Z" fill={PAPER} fillOpacity={0.9} />
      <g fill="var(--ll-text)" fillOpacity={0.55}>
        {[
          [104, 69],
          [114, 72],
          [120, 66.5],
          [132, 70],
          [140, 66],
          [110, 66],
          [146, 68],
          [126, 73],
        ].map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r={0.9} />
        ))}
      </g>
      {/* The light, crossing under the plate. */}
      <g className="ll-pic-slide" style={travel(76)}>
        <path d="M68 79L86 61" stroke="var(--ll-accent)" strokeOpacity={0.2} strokeWidth={10} />
        <path d="M68 79L86 61" {...ACCENT} strokeWidth={2.4} />
      </g>
      {/* The cable, and the screen where the plate's sky comes up. */}
      <path d="M192 74C204 74 204 96 214 96" {...FAINT} strokeDasharray="2 4" />
      <rect x={198} y={16} width={68} height={52} rx={4} {...INK} fill={NIGHT} />
      <Night seed={21} x={202} y={20} w={60} h={44} n={26} rx={1} />
      <path d="M232 68V82" {...INK} strokeWidth={2} />
      <path d="M218 84H246" {...INK} strokeWidth={2} />
      <path
        className="ll-pic-draw"
        pathLength={1}
        d="M202 64H262"
        stroke="var(--ll-accent)"
        strokeWidth={1.4}
      />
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

/* 3. Publish everything openly: the paper open on its figure, a plate with
   its flash ringed, the catalogue behind it with the flash's row marked,
   and copies of both going out. */
function PublishOpenly() {
  const rows = [44, 51, 58, 65, 72, 79, 86, 93];
  return (
    <Frame>
      <defs>
        <linearGradient id="ll-spine" x1="0" x2="1">
          <stop offset="0" stopColor="var(--ll-text)" stopOpacity="0" />
          <stop offset="0.5" stopColor="var(--ll-text)" stopOpacity="0.16" />
          <stop offset="1" stopColor="var(--ll-text)" stopOpacity="0" />
        </linearGradient>
      </defs>
      <Shadow x={124} y={110} rx={92} />
      {/* The catalogue, a sheet of rows behind the paper; one row is the flash. */}
      <g transform="rotate(-7 52 62)">
        <rect
          x={20}
          y={22}
          width={64}
          height={82}
          rx={2}
          {...INK}
          strokeOpacity={0.45}
          fill={PAPER}
        />
        <rect x={26} y={30} width={52} height={6} rx={1} fill="var(--ll-mark)" fillOpacity={0.5} />
        {rows.map((y, i) => (
          <g key={y}>
            {i === 3 && (
              <rect
                x={25}
                y={y - 3.5}
                width={54}
                height={7}
                fill="var(--ll-accent)"
                fillOpacity={0.14}
              />
            )}
            <path d={`M28 ${y}H40M44 ${y}H58M62 ${y}H76`} {...FAINT} strokeOpacity={0.4} />
          </g>
        ))}
        <circle cx={36} cy={65} r={1.6} fill="var(--ll-accent)" />
      </g>
      {/* The journal, open: its pages, and the shadow in its spine. */}
      <path d="M66 20Q100 15 134 21V107Q100 101 66 105Z" {...INK} fill={PAPER} />
      <path d="M134 21Q168 15 202 20V105Q168 101 134 107Z" {...INK} fill={PAPER} />
      <rect x={126} y={20} width={16} height={87} fill="url(#ll-spine)" />
      {/* Left page: a title, the plate as its figure, a caption. */}
      <path d="M75 29H120M75 34.5H108" {...INK} strokeOpacity={0.5} />
      <Night seed={31} x={75} y={41} w={51} h={38} n={22} />
      <Flash x={106} y={55} r={1.9} />
      <circle
        className="ll-pic-draw"
        pathLength={1}
        cx={106}
        cy={55}
        r={6.5}
        {...ACCENT}
        strokeWidth={1.3}
      />
      <path d="M75 86H124M75 91H118M75 96H121" {...FAINT} strokeOpacity={0.34} />
      {/* Right page: two columns of text. */}
      {[28, 33, 38, 43, 48, 53, 58, 63, 68, 73, 78, 83, 88, 93].map((y) => (
        <path
          key={y}
          d={`M143 ${y}H164M170 ${y}H${y % 10 === 3 ? 186 : 193}`}
          {...FAINT}
          strokeOpacity={0.3}
        />
      ))}
      {/* Copies going out to others, one after another. */}
      {[
        [220, 26, -6],
        [236, 54, 4],
        [222, 80, -2],
      ].map(([x, y, a], i) => (
        <g
          key={i}
          className="ll-pic-blink"
          style={turn(i)}
          transform={`rotate(${a} ${x + 14} ${y + 10})`}
        >
          <rect
            x={x}
            y={y}
            width={30}
            height={22}
            rx={1.5}
            {...INK}
            strokeOpacity={0.5}
            fill={PAPER}
          />
          <rect x={x + 3} y={y + 3} width={14} height={11} rx={0.8} fill={NIGHT} />
          <circle cx={x + 12} cy={y + 7} r={1.3} fill="var(--ll-accent)" />
          <path
            d={`M${x + 20} ${y + 5}H${x + 27}M${x + 20} ${y + 9}H${x + 26}M${x + 4} ${y + 18}H${x + 26}`}
            {...FAINT}
            strokeOpacity={0.4}
          />
        </g>
      ))}
      <path
        d="M204 40Q212 36 218 36M204 64Q220 64 234 64M204 88Q212 90 220 90"
        {...FAINT}
        strokeDasharray="2 3"
      />
    </Frame>
  );
}

/* 4. Compare with other observatories: three observatories under their own
   skies (a great dome, twin domes, a roll-off shed), the same flash in each
   sky, and a line that joins them. */
function CompareObservatories() {
  const panels = [12, 100, 188];
  const W = 80;
  const flash = (x: number) => ({ x: x + 54, y: 34 });
  return (
    <Frame>
      <defs>
        {panels.map((x, i) => (
          <clipPath key={x} id={`ll-obs-${i}`}>
            <rect x={x} y={12} width={W} height={98} rx={6} />
          </clipPath>
        ))}
      </defs>
      {panels.map((x, i) => {
        const f = flash(x);
        return (
          <g key={x}>
            <g clipPath={`url(#ll-obs-${i})`}>
              <rect x={x} y={12} width={W} height={98} fill={NIGHT} />
              {/* The Milky Way, faint, across each sky. */}
              <ellipse
                cx={x + 36}
                cy={40}
                rx={52}
                ry={9}
                transform={`rotate(-28 ${x + 36} 40)`}
                fill={PALE}
                fillOpacity={0.07}
              />
              <Stars
                seed={70 + i * 3}
                x={x + 3}
                y={15}
                w={W - 6}
                h={62}
                n={26}
                scale={0.75}
                fill={PALE}
              />
              {/* The hill. */}
              <path
                d={`M${x} 96Q${x + 22} ${82 - i * 3} ${x + 44} 88T${x + W} ${86 + i * 2}V110H${x}Z`}
                fill="#000"
                fillOpacity={0.4}
              />
              {i === 0 && (
                <g>
                  {/* A great dome on its drum, the slit open, the tube inside. */}
                  <rect x={x + 22} y={78} width={36} height={16} fill="var(--ll-ink-2)" />
                  <path d={`M${x + 20} 78A20 20 0 0 1 ${x + 60} 78Z`} fill="var(--ll-ink-2)" />
                  <path
                    d={`M${x + 20} 78A20 20 0 0 1 ${x + 40} 58V78Z`}
                    fill={PALE}
                    fillOpacity={0.22}
                  />
                  <path d={`M${x + 41} 59L${x + 49} 61L${x + 46} 78H${x + 39}Z`} fill={NIGHT} />
                  <path
                    d={`M${x + 42} 76L${x + 47} 64`}
                    stroke={PALE}
                    strokeOpacity={0.6}
                    strokeWidth={3}
                    strokeLinecap="round"
                  />
                  <rect x={x + 37} y={86} width={6} height={8} fill={NIGHT} fillOpacity={0.7} />
                </g>
              )}
              {i === 1 &&
                [x + 24, x + 52].map((cx, j) => (
                  <g key={cx}>
                    <rect
                      x={cx - 10}
                      y={82 - j * 2}
                      width={20}
                      height={12 + j * 2}
                      fill="var(--ll-ink-2)"
                    />
                    <path
                      d={`M${cx - 11} ${82 - j * 2}A11 11 0 0 1 ${cx + 11} ${82 - j * 2}Z`}
                      fill="var(--ll-ink-2)"
                    />
                    <path
                      d={`M${cx - 11} ${82 - j * 2}A11 11 0 0 1 ${cx} ${71 - j * 2}V${82 - j * 2}Z`}
                      fill={PALE}
                      fillOpacity={0.22}
                    />
                    <path
                      d={`M${cx + 1} ${72 - j * 2}L${cx + 5} ${73 - j * 2}L${cx + 3} ${82 - j * 2}H${cx}Z`}
                      fill={NIGHT}
                    />
                  </g>
                ))}
              {i === 2 && (
                <g>
                  {/* A shed whose roof has rolled back on its rails, the telescope out on its pier. */}
                  <path
                    d={`M${x + 10} 80H${x + 70}`}
                    stroke={PALE}
                    strokeOpacity={0.4}
                    strokeWidth={1}
                  />
                  <rect x={x + 14} y={80} width={30} height={14} fill="var(--ll-ink-2)" />
                  <path
                    d={`M${x + 44} 76L${x + 58} 72L${x + 72} 76V80H${x + 44}Z`}
                    fill="var(--ll-ink-2)"
                  />
                  <path
                    d={`M${x + 44} 76L${x + 58} 72V80H${x + 44}Z`}
                    fill={PALE}
                    fillOpacity={0.22}
                  />
                  <path
                    d={`M${x + 29} 80V70`}
                    stroke={PALE}
                    strokeOpacity={0.55}
                    strokeWidth={2.2}
                  />
                  <path
                    d={`M${x + 22} 76L${x + 38} 60`}
                    stroke={PALE}
                    strokeOpacity={0.75}
                    strokeWidth={4.5}
                    strokeLinecap="round"
                  />
                </g>
              )}
            </g>
            <rect x={x} y={12} width={W} height={98} rx={6} {...INK} strokeOpacity={0.5} />
            {/* The same flash in each sky, and its ring. */}
            <Flash x={f.x} y={f.y} r={2.2} className="ll-pic-blink" style={turn(i)} />
            <circle cx={f.x} cy={f.y} r={7} {...ACCENT} strokeWidth={1.2} strokeOpacity={0.8} />
          </g>
        );
      })}
      {/* The line that joins the three. */}
      <path
        className="ll-pic-draw"
        pathLength={1}
        d={`M${flash(12).x + 7} 34H${flash(100).x - 7}M${flash(100).x + 7} 34H${flash(188).x - 7}`}
        {...ACCENT}
        strokeWidth={1.2}
        strokeDasharray="2 3"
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

/* Ideas -------------------------------------------------------------------- */

/* Fewer in Earth's shadow: the Earth, the shadow it casts away from the sun,
   and flashes along an orbit everywhere but in the shadow. */
function EarthShadow() {
  const lit: [number, number][] = [
    [30, 17.5],
    [11, 23],
    [11, 41],
    [30, 46.5],
  ];
  return (
    <>
      <path d="M22 21L62 25V39L22 43Z" fill="var(--ll-text)" fillOpacity={0.16} />
      <ellipse cx={31} cy={32} rx={26} ry={14.5} {...FAINT} strokeDasharray="2 3" />
      <circle cx={22} cy={32} r={11} fill="var(--ll-ink-2)" fillOpacity={0.45} />
      <circle cx={22} cy={32} r={11} {...INK} strokeOpacity={0.8} />
      <circle cx={57} cy={32} r={3} {...INK} strokeOpacity={0.35} strokeDasharray="1.5 2" />
      {lit.map(([x, y], i) => (
        <circle
          key={i}
          className="ll-pic-blink"
          style={turn(i)}
          cx={x}
          cy={y}
          r={2.6}
          fill="var(--ll-accent)"
        />
      ))}
    </>
  );
}

/* More on certain dates: a calendar page with a few days lit. */
function Calendar() {
  const days = Array.from({ length: 15 }, (_, i) => [
    15 + (i % 5) * 8.5,
    31 + Math.floor(i / 5) * 8.5,
  ]);
  const marked = [3, 7, 11];
  return (
    <>
      <rect x={8} y={14} width={48} height={42} rx={4} fill="var(--ll-ink-2)" fillOpacity={0.22} />
      <rect x={8} y={14} width={48} height={42} rx={4} {...INK} strokeOpacity={0.8} />
      <path d="M8 23H56" {...INK} strokeOpacity={0.8} />
      <path
        d="M20 9V18M44 9V18"
        stroke="var(--ll-text)"
        strokeOpacity={0.8}
        strokeWidth={2.4}
        strokeLinecap="round"
      />
      {days.map(([x, y], i) =>
        marked.includes(i) ? null : (
          <circle key={i} cx={x} cy={y} r={1.5} fill="var(--ll-text)" fillOpacity={0.4} />
        )
      )}
      {marked.map((d, i) => (
        <circle
          key={d}
          className="ll-pic-blink"
          style={turn(i)}
          cx={days[d][0]}
          cy={days[d][1]}
          r={3.2}
          fill="var(--ll-accent)"
        />
      ))}
    </>
  );
}

/* Fewer during magnetic storms: the Earth in its magnetic field, the solar
   wind pressing on it, and one faint flash. */
function MagneticStorm() {
  return (
    <>
      <path
        d="M2 12Q6 9 10 12T18 12M2 20Q6 17 10 20T18 20M2 28Q6 25 10 28T18 28"
        {...INK}
        strokeOpacity={0.5}
      />
      <path d="M36 31C14 12 14 70 36 49M36 31C58 12 58 70 36 49" {...INK} strokeOpacity={0.55} />
      <path d="M36 31C24 22 24 58 36 49M36 31C48 22 48 58 36 49" {...INK} strokeOpacity={0.35} />
      <circle cx={36} cy={40} r={9} fill="var(--ll-ink-2)" fillOpacity={0.45} />
      <circle cx={36} cy={40} r={9} {...INK} strokeOpacity={0.8} />
      <circle
        className="ll-pic-pulse"
        cx={54}
        cy={12}
        r={2.6}
        fill="var(--ll-accent)"
        fillOpacity={0.55}
      />
    </>
  );
}

/* Or flaws in the plates: a cracked, dusty plate, and a loupe over a point
   that may be a star's kind of light or a flaw. */
function PlateFlaw() {
  return (
    <>
      <rect x={4} y={8} width={40} height={40} rx={3} fill="var(--ll-ink-2)" fillOpacity={0.2} />
      <rect x={4} y={8} width={40} height={40} rx={3} {...INK} strokeOpacity={0.8} />
      <path d="M8 42L16 34L19 37L27 27" {...INK} strokeOpacity={0.7} />
      <circle cx={14} cy={16} r={1} fill="var(--ll-text)" fillOpacity={0.55} />
      <circle cx={22} cy={20} r={0.8} fill="var(--ll-text)" fillOpacity={0.55} />
      <circle cx={10} cy={26} r={1.2} fill="var(--ll-text)" fillOpacity={0.55} />
      <circle cx={40} cy={36} r={14} fill="var(--ll-ground)" fillOpacity={0.85} />
      <circle
        cx={40}
        cy={36}
        r={14}
        stroke="var(--ll-text)"
        strokeOpacity={0.8}
        strokeWidth={2.4}
        fill="none"
      />
      <path
        d="M50 46L59 55"
        stroke="var(--ll-text)"
        strokeOpacity={0.8}
        strokeWidth={5}
        strokeLinecap="round"
      />
      <circle className="ll-pic-pulse" cx={40} cy={36} r={3.4} fill="var(--ll-accent)" />
    </>
  );
}

/**
 * The icon for one idea in the row, by the idea's id. It sits inside a row
 * item whose `--n` is its place in the row, which the loops add to their
 * delay, so the icons play from left to right.
 */
export function IdeaIcon({ id }: { id: string }) {
  let picture: ReactNode;
  switch (id) {
    case 'shadow':
      picture = <EarthShadow />;
      break;
    case 'dates':
      picture = <Calendar />;
      break;
    case 'storms':
      picture = <MagneticStorm />;
      break;
    default:
      picture = <PlateFlaw />;
  }
  return (
    <svg viewBox="0 0 64 64" aria-hidden className="h-[76px] w-[76px] shrink-0">
      {picture}
    </svg>
  );
}

/* The archive ------------------------------------------------------------- */

/**
 * Beside "A sky we can never photograph again": a drawer of plates in their
 * envelopes, one faded and one cracked, and one plate lifted out to the
 * light, where a flash shows on its glass.
 */
export function ArchivePicture() {
  const sleeves = Array.from({ length: 13 }, (_, i) => 52 + i * 20);
  return (
    <svg viewBox="0 0 360 260" aria-hidden className="block h-auto w-full">
      <path d="M16 236H344" {...FAINT} />
      {/* The light the lifted plate is held to. */}
      <circle cx={176} cy={74} r={78} fill="var(--ll-ground)" fillOpacity={0.9} />
      {/* The plates standing in their envelopes. */}
      {sleeves.map((x, i) => {
        if (i === 6) return null;
        const faded = i === 3;
        const cracked = i === 10;
        return (
          <g key={x}>
            <path
              d={`M${x} 172V136Q${x} 132 ${x + 4} 132H${x + 12}Q${x + 16} 132 ${x + 16} 136V172`}
              {...(faded ? FAINT : INK)}
              strokeDasharray={faded ? '3 3' : undefined}
            />
            {cracked && (
              <path d={`M${x + 4} 140L${x + 9} 150L${x + 6} 156L${x + 12} 166`} {...INK} />
            )}
          </g>
        );
      })}
      {/* The drawer. */}
      <path d="M36 172H324V226Q324 232 318 232H42Q36 232 36 226Z" {...INK} />
      <path d="M36 172L52 156M324 172L308 156" {...FAINT} />
      <path d="M160 200H200" {...INK} strokeWidth={3} />
      {/* The plate lifted out of its place in the row. */}
      <g className="ll-pic-drift">
        <path d="M172 150V122" {...FAINT} strokeDasharray="2 4" />
        <rect x={132} y={30} width={88} height={88} rx={3} {...INK} />
        <rect x={137} y={35} width={78} height={78} rx={1} {...FAINT} />
        <Stars seed={1950} x={140} y={38} w={72} h={72} n={34} />
        <Flash x={192} y={60} r={2.6} className="ll-pic-blink" style={turn(1)} />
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
