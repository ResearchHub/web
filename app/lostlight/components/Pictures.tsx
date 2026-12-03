import type { CSSProperties, ReactNode } from 'react';
import {
  Dome,
  Earth,
  Flash,
  Glow,
  Loupe,
  P,
  Plate,
  Ridge,
  Sparkle,
  Sputnik,
  StarField,
  r2,
} from '../art/kit';

/**
 * The page's larger small pictures: one for each step of the story
 * (`StoryPicture`), one for each item in the list (`ItemPicture`), and the
 * archive beside "A sky we can never photograph again" (`ArchivePicture`).
 * The timeline's, the rules' and the starter kit's icons are in Icons.tsx,
 * and the row's figures, which the reader can work, in IdeaFigures.tsx.
 *
 * They are drawn in the page's flat hand with the shapes of `art/kit.tsx`:
 * no outlines, a darker fill for a shaded side, a soft glow behind what
 * shines, and gold only for a flash or the finding of one. Each is a panel
 * with a ground of its own, drawn complete; where motion is welcome one
 * part runs a slow loop that acts the idea out (`ll-pic-*` in
 * lostlight.css). They carry no words beyond a date on a tab, and the text
 * beside each says what it is, so they are hidden from assistive
 * technology.
 */

/** A part's turn in its picture's sequence, how far a sliding part travels, and a loop's delay. */
const turn = (i: number) => ({ '--i': i }) as CSSProperties;
const travel = (dx: number, dy = 0) => ({ '--dx': `${dx}px`, '--dy': `${dy}px` }) as CSSProperties;
const wait = (d: number) => ({ '--d': `${d}s` }) as CSSProperties;

/** A picture: a panel that fills its box, on a flat ground of its own. */
function Panel({
  w,
  h,
  fill,
  children,
}: {
  w: number;
  h: number;
  fill: string;
  children: ReactNode;
}) {
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="block h-auto w-full" aria-hidden>
      <rect width={w} height={h} fill={fill} />
      {children}
    </svg>
  );
}

/** A date on a small cream tab, as on a plate's envelope. */
function Tab({ x, y, text, size = 12 }: { x: number; y: number; text: string; size?: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect
        width={r2(text.length * size * 0.58 + size * 1.1)}
        height={r2(size * 1.7)}
        rx={r2(size * 0.45)}
        fill={P.cream}
      />
      <text
        x={r2(size * 0.55)}
        y={r2(size * 1.22)}
        fontSize={size}
        fontWeight={700}
        fill="var(--ll-on-accent)"
        style={{ fontFamily: 'var(--ll-label)', letterSpacing: '0.06em' }}
      >
        {text}
      </text>
    </g>
  );
}

/**
 * A glass plate (the kit's `Plate`) with its stars drawn bold enough to read
 * at a small picture's size. Everything else is the kit's: `children` are
 * drawn over the sky in the plate's own units.
 */
function Glass({
  x,
  y,
  w,
  seed,
  stars = 14,
  frame,
  label,
  children,
}: {
  x: number;
  y: number;
  w: number;
  seed: number;
  stars?: number;
  frame?: string;
  label?: string;
  children?: ReactNode;
}) {
  const m = r2(w * 0.12);
  return (
    <Plate x={x} y={y} w={w} seed={seed} stars={0} frame={frame} label={label}>
      <StarField
        seed={seed}
        x={m}
        y={m}
        w={r2(w - m * 2)}
        h={r2(w - m * 2)}
        n={stars}
        scale={r2(Math.max(0.75, w / 170))}
        twinkle={false}
      />
      {children}
    </Plate>
  );
}

/** A ring that draws itself round a find, in gold. */
function DrawnRing({ x, y, r, width = 3 }: { x: number; y: number; r: number; width?: number }) {
  return (
    <circle
      className="ll-pic-draw"
      pathLength={1}
      cx={x}
      cy={y}
      r={r}
      fill="none"
      stroke={P.gold}
      strokeWidth={width}
      strokeLinecap="round"
    />
  );
}

/** A dashed ring round a place where nothing is. */
function EmptyRing({ x, y, r, width = 2.5 }: { x: number; y: number; r: number; width?: number }) {
  return (
    <circle
      cx={x}
      cy={y}
      r={r}
      fill="none"
      stroke={P.pale}
      strokeWidth={width}
      strokeLinecap="round"
      strokeDasharray={`${r2(width * 1.4)} ${r2(width * 2.6)}`}
      opacity={0.75}
    />
  );
}

/* The story ---------------------------------------------------------------- */

/** Where the nine sit on a plate, close together, in its own 0 to 1 units. */
const NINE: [number, number][] = [
  [0.4, 0.34],
  [0.52, 0.3],
  [0.63, 0.36],
  [0.35, 0.47],
  [0.49, 0.45],
  [0.62, 0.49],
  [0.41, 0.59],
  [0.54, 0.61],
  [0.66, 0.6],
];
const NINE_AT = { u: 0.51, v: 0.46, r: 0.25 };

/* 1. A telescope takes a picture: a dome on its ridge at night, the cone of
   sky its telescope sees, and the glass plate that keeps it, dated. */
function StoryExposure() {
  return (
    <Panel w={400} h={300} fill={P.deep}>
      <Glow x={210} y={340} r={300} tone="violet" opacity={0.9} />
      <StarField seed={12} x={8} y={8} w={210} h={170} n={16} sparkles={2} scale={0.9} />
      <Ridge seed={11} y={240} amp={30} fill={P.indigo} x0={-40} x1={440} step={80} bottom={320} />
      <g opacity={0.24}>
        <path className="ll-beam" d="M203 143L232 26L344 138L214 155Z" fill={P.white} />
      </g>
      <g opacity={0.55}>
        <Glow className="ll-pic-pulse" x={288} y={82} r={120} tone="white" />
      </g>
      <Glass x={226} y={20} w={124} seed={1950} stars={16} label="12 APR 1950" />
      <Ridge seed={5} y={278} amp={14} fill={P.night} x0={-40} x1={440} step={80} bottom={320} />
      <ellipse cx={138} cy={302} rx={150} ry={42} fill={P.night} />
      <Dome x={138} y={264} s={1.12} tilt={50} />
    </Panel>
  );
}

/* 2. Nine points that are not stars: the same field three times, standing
   in a row. Half an hour earlier, nothing; on the night, nine points close
   together; six days later, nothing again. */
function StoryNine() {
  const side = 100;
  const mid = 168;
  const foot = 240;
  const empty = (
    <EmptyRing
      x={r2(NINE_AT.u * side)}
      y={r2(NINE_AT.v * side)}
      r={r2(NINE_AT.r * side)}
      width={2.2}
    />
  );
  return (
    <Panel w={400} h={300} fill={P.indigo}>
      <g opacity={0.75}>
        <Glow className="ll-pic-pulse" x={200} y={150} r={190} tone="gold" />
      </g>
      <rect y={foot} width={400} height={300 - foot} fill={P.deep} />
      <rect y={foot} width={400} height={7} fill={P.violet} opacity={0.55} />
      <Glass
        x={10}
        y={foot - side}
        w={side}
        seed={412}
        stars={12}
        frame={P.lilac}
        label="30 MIN EARLIER"
      >
        {empty}
      </Glass>
      <Glass
        x={290}
        y={foot - side}
        w={side}
        seed={412}
        stars={12}
        frame={P.lilac}
        label="6 DAYS LATER"
      >
        {empty}
      </Glass>
      <Glass x={116} y={foot - mid} w={mid} seed={412} stars={12} label="12 APR 1950">
        <g className="ll-pic-pulse">
          {NINE.map(([u, v]) => (
            <Flash key={`${u}-${v}`} x={r2(u * mid)} y={r2(v * mid)} r={3} />
          ))}
        </g>
        <DrawnRing x={r2(NINE_AT.u * mid)} y={r2(NINE_AT.v * mid)} r={r2(NINE_AT.r * mid)} />
      </Glass>
    </Panel>
  );
}

/* 3. Nothing human was up there: the Earth in 1950 with an empty orbit
   round it, and Sputnik still on its page of the calendar, 1957. */
function StoryNothing() {
  return (
    <Panel w={400} h={300} fill={P.deep}>
      <Glow x={146} y={132} r={210} tone="violet" opacity={0.8} />
      <StarField seed={57} x={8} y={8} w={384} h={284} n={20} sparkles={2} scale={0.9} />
      {/* The orbit's far half, the Earth, then its near half. */}
      <g transform="translate(146 132) rotate(-14)" opacity={0.75}>
        <path
          className="ll-beam"
          d="M-138 0A138 45 0 0 1 138 0"
          fill="none"
          stroke={P.pale}
          strokeWidth={3}
          strokeLinecap="round"
          strokeDasharray="3 10"
        />
      </g>
      <Earth id="ll-pic-earth-nothing" x={146} y={132} r={64} />
      <g transform="translate(146 132) rotate(-14)" opacity={0.9}>
        <path
          className="ll-beam"
          d="M-138 0A138 45 0 0 0 138 0"
          fill="none"
          stroke={P.pale}
          strokeWidth={3}
          strokeLinecap="round"
          strokeDasharray="3 10"
        />
      </g>
      <Tab x={20} y={22} text="1950" size={15} />
      {/* The calendar's page for 1957, where Sputnik waits. */}
      <g transform="rotate(5 322 212)">
        <rect x={262} y={150} width={120} height={128} rx={14} fill={P.indigo} />
        <path d="M262 164Q262 150 276 150H368Q382 150 382 164V190H262Z" fill={P.coral} />
        <rect x={289} y={141} width={8} height={18} rx={4} fill={P.pale} />
        <rect x={347} y={141} width={8} height={18} rx={4} fill={P.pale} />
        <text
          x={322}
          y={182}
          textAnchor="middle"
          fontSize={24}
          fontWeight={800}
          fill={P.white}
          style={{ fontFamily: 'var(--ll-display)' }}
        >
          1957
        </text>
        <g className="ll-bob" style={travel(0, -4)}>
          <Sputnik x={344} y={236} s={0.82} rotate={-16} />
        </g>
      </g>
    </Panel>
  );
}

/** The picture for one step of the story, by the step's id. */
export function StoryPicture({ id }: { id: string }) {
  switch (id) {
    case 'exposure':
      return <StoryExposure />;
    case 'nine':
      return <StoryNine />;
    default:
      return <StoryNothing />;
  }
}

/* The list ----------------------------------------------------------------- */

/* 1. Scan a collection: sleeved plates waiting, one on the scanner's glass
   with the bar of light crossing under it, and its sky up on the screen
   with the same bar crossing. */
function ScanCollection() {
  return (
    <Panel w={560} h={340} fill={P.teal}>
      <rect y={174} width={560} height={166} fill="#0f9a8b" />
      <g transform="translate(0 -18)">
        {/* The plates still to scan, in their paper sleeves. */}
        {[0, 1, 2].map((k) => {
          const x = 16 + k * 15;
          const y = 208 + k * 6;
          return (
            <g key={k}>
              <rect x={x + 6} y={y - 9} width={46} height={16} rx={3} fill={P.pale} />
              <rect x={x} y={y} width={58} height={80} rx={6} fill={k % 2 ? '#f6dc98' : P.cream} />
              <rect x={x + 9} y={y + 13} width={24} height={8} rx={4} fill={P.coral} />
            </g>
          );
        })}
        {/* The scanner: its lid propped open behind, its body, its glass. */}
        <ellipse cx={262} cy={274} rx={150} ry={11} fill="#0b7d72" opacity={0.7} />
        <path d="M170 176H400L416 84H186Z" fill="#d9d0ff" />
        <path d="M182 168H392L405 92H195Z" fill={P.lilac} />
        <path d="M358 236L400 176V208L358 268Z" fill="#8f78ee" />
        <path d="M128 236H358V262Q358 268 352 268H134Q128 268 128 262Z" fill="#cfc4ff" />
        <rect x={140} y={249} width={62} height={7} rx={3.5} fill="#a797ee" />
        <circle cx={338} cy={252} r={5} fill={P.cyan} />
        <g transform="matrix(1 0 -0.42 0.6 170 176)">
          <rect width={230} height={100} fill={P.pale} />
          <rect x={12} y={10} width={206} height={80} rx={5} fill={P.night} />
          <Glass x={78} y={13} w={74} seed={31} stars={10} />
          {/* The light, crossing under the plate. */}
          <g className="ll-pic-slide" style={travel(150)}>
            <rect x={22} y={10} width={18} height={80} fill={P.white} opacity={0.35} />
            <rect x={28} y={10} width={6} height={80} rx={3} fill={P.white} />
          </g>
        </g>
        {/* The cable, and the screen where the plate's sky comes up. */}
        <path
          d="M400 198C420 216 446 214 462 204"
          fill="none"
          stroke={P.indigo}
          strokeWidth={5}
          strokeLinecap="round"
        />
        <rect x={481} y={172} width={14} height={26} fill="#a797ee" />
        <rect x={456} y={195} width={64} height={12} rx={6} fill={P.pale} />
        <rect x={430} y={84} width={118} height={92} rx={10} fill={P.pale} />
        <rect x={438} y={92} width={102} height={70} rx={5} fill={P.night} />
        <StarField seed={31} x={443} y={97} w={92} h={60} n={14} scale={0.75} twinkle={false} />
        <g className="ll-pic-slide" style={travel(86)}>
          <rect x={440} y={92} width={12} height={70} fill={P.white} opacity={0.3} />
          <rect x={444} y={92} width={5} height={70} rx={2.5} fill={P.white} />
        </g>
      </g>
    </Panel>
  );
}

/* 2. Find the points that appear once: one field on two nights. On the
   first an empty ring where the point would be; on the second the point,
   ringed, under the loupe, which goes across to check the empty place. */
function FindOnce() {
  const w = 190;
  const at = { x: 118, y: 76 };
  return (
    <Panel w={560} h={340} fill={P.deep}>
      <Glow x={280} y={160} r={330} tone="violet" opacity={0.9} />
      <rect y={286} width={560} height={54} fill={P.night} />
      <ellipse cx={149} cy={270} rx={84} ry={8} fill={P.night} opacity={0.7} />
      <ellipse cx={411} cy={270} rx={84} ry={8} fill={P.night} opacity={0.7} />
      <Glass x={54} y={58} w={w} seed={7} stars={18} frame={P.lilac} label="NIGHT 1">
        <EmptyRing x={at.x} y={at.y} r={18} />
      </Glass>
      <Glass x={316} y={58} w={w} seed={7} stars={18} label="NIGHT 2">
        <Flash className="ll-pic-pulse" x={at.x} y={at.y} r={5.5} />
        <DrawnRing x={at.x} y={at.y} r={18} />
      </Glass>
      <g className="ll-pic-slide" style={travel(-262)}>
        <Loupe x={316 + at.x} y={58 + at.y} r={42} rotate={-38} />
      </g>
    </Panel>
  );
}

/* 3. Publish everything openly: the catalogue, the paper and the code rise
   out of an open box, toward the world. */
function PublishOpenly() {
  const code: [number, number, string][][] = [
    [
      [10, 34, P.pink],
      [50, 24, P.pale],
    ],
    [
      [20, 22, P.cyan],
      [48, 38, P.lilac],
    ],
    [
      [20, 44, P.teal],
      [70, 16, P.coral],
    ],
    [
      [30, 30, P.lilac],
      [66, 20, P.cyan],
    ],
    [[20, 26, P.pink]],
    [
      [10, 18, P.pale],
      [34, 40, P.teal],
    ],
  ];
  return (
    <Panel w={560} h={340} fill={P.violet}>
      <rect y={292} width={560} height={48} fill="#4f2cc0" />
      <Earth id="ll-pic-earth-publish" x={492} y={62} r={40} shade="none" />
      <Sparkle className="ll-twinkle" x={62} y={64} r={9} fill={P.cream} />
      <Sparkle className="ll-twinkle" style={wait(1.4)} x={438} y={214} r={7} />
      <Sparkle className="ll-twinkle" style={wait(2.2)} x={96} y={228} r={6} />
      {/* The light out of the box. */}
      <g opacity={0.2}>
        <path className="ll-beam" d="M226 236H334L430 20H130Z" fill={P.white} />
      </g>
      {/* The box's far wall and flaps, then what rises out of it, then its front. */}
      <path d="M218 228H342L354 244H206Z" fill="#b9502a" />
      <path d="M206 242L156 222L168 206L218 228Z" fill="#ffb08f" />
      <path d="M354 242L404 222L392 206L342 228Z" fill="#ffb08f" />
      <g className="ll-float" style={{ ...wait(0.6), ...travel(0, -9) }}>
        <g transform="translate(108 86) rotate(-12)">
          {/* The catalogue: rows, the find's row marked. */}
          <rect width={108} height={130} rx={10} fill={P.pale} />
          <path d="M0 10Q0 0 10 0H98Q108 0 108 10V26H0Z" fill={P.indigo} />
          <rect x={12} y={9} width={44} height={8} rx={4} fill={P.lilac} />
          {[0, 1, 2, 3, 4, 5].map((k) => (
            <rect
              key={k}
              x={10}
              y={36 + k * 15}
              width={k === 2 ? 88 : 88 - ((k * 23) % 34)}
              height={9}
              rx={4.5}
              fill={k === 2 ? P.gold : P.lilac}
            />
          ))}
        </g>
      </g>
      <g className="ll-float" style={travel(0, -12)}>
        <g transform="translate(226 40) rotate(3)">
          {/* The paper: its title, a few lines, and the plate with the find. */}
          <rect width={108} height={136} rx={10} fill={P.white} />
          <rect x={12} y={14} width={66} height={11} rx={5.5} fill={P.indigo} />
          <rect x={12} y={34} width={84} height={6} rx={3} fill={P.lilac} />
          <rect x={12} y={45} width={58} height={6} rx={3} fill={P.lilac} />
          <rect x={12} y={62} width={84} height={62} rx={7} fill={P.night} />
          <StarField seed={3} x={16} y={66} w={76} h={54} n={9} scale={0.6} twinkle={false} />
          <Flash x={62} y={90} r={3.2} />
          <circle cx={62} cy={90} r={11} fill="none" stroke={P.gold} strokeWidth={2.4} />
        </g>
      </g>
      <g className="ll-float" style={{ ...wait(1.2), ...travel(0, -8) }}>
        <g transform="translate(346 82) rotate(12)">
          {/* The code. */}
          <rect width={108} height={130} rx={10} fill={P.night} />
          <circle cx={14} cy={14} r={4} fill={P.pink} />
          <circle cx={27} cy={14} r={4} fill={P.cream} />
          <circle cx={40} cy={14} r={4} fill={P.teal} />
          {code.map((row, k) =>
            row.map(([x, width, fill]) => (
              <rect
                key={`${k}-${x}`}
                x={x}
                y={34 + k * 15}
                width={width}
                height={8}
                rx={4}
                fill={fill}
              />
            ))
          )}
        </g>
      </g>
      <path d="M206 242H354V292Q354 300 346 300H214Q206 300 206 292Z" fill={P.coral} />
      <path d="M206 284H354V292Q354 300 346 300H214Q206 300 206 292Z" fill="#e0683c" />
      <rect x={256} y={258} width={48} height={12} rx={6} fill="#ffb08f" />
    </Panel>
  );
}

/* 4. Compare with other observatories: three different domes on one ridge,
   each with its own plate held up; the same point lights on each in turn,
   and a line joins them. */
function CompareObservatories() {
  const domes = [
    { x: 96, tone: 'pale', seed: 61 },
    { x: 280, tone: 'pink', seed: 62 },
    { x: 464, tone: 'teal', seed: 63 },
  ] as const;
  const w = 96;
  const at = { x: 58, y: 40 };
  const top = 34;
  return (
    <Panel w={560} h={340} fill={P.blue}>
      <StarField seed={44} x={10} y={8} w={540} h={170} n={12} />
      <Ridge seed={21} y={262} amp={30} fill="#2f5bd8" x0={-60} x1={640} step={100} bottom={360} />
      <Ridge seed={9} y={304} amp={12} fill="#22409f" x0={-60} x1={640} step={100} bottom={360} />
      {domes.map((dome) => (
        <g key={dome.x}>
          <ellipse cx={dome.x} cy={330} rx={104} ry={30} fill="#22409f" />
          <path
            d={`M${dome.x - 7} 196L${dome.x - 42} ${top + w - 4}H${dome.x + 42}L${dome.x + 7} 196Z`}
            fill={P.white}
            opacity={0.16}
          />
          <Dome x={dome.x} y={306} s={0.84} tilt={0} tone={dome.tone} />
          <Glass x={dome.x - w / 2} y={top} w={w} seed={dome.seed} stars={10} />
        </g>
      ))}
      {/* The line that joins the same point on all three. */}
      <path
        className="ll-pic-draw"
        pathLength={1}
        d={`M${domes[0].x - w / 2 + at.x} ${top + at.y}H${domes[2].x - w / 2 + at.x}`}
        fill="none"
        stroke={P.gold}
        strokeWidth={3}
        strokeLinecap="round"
      />
      {domes.map((dome, i) => (
        <Flash
          key={dome.x}
          className="ll-pic-blink"
          style={turn(i)}
          x={dome.x - w / 2 + at.x}
          y={top + at.y}
          r={5}
        />
      ))}
    </Panel>
  );
}

/* 5. Repeat the published analyses: the published chart on its page, and
   the same chart built again from your own plate, bar for bar. */
function RepeatAnalyses() {
  const bars = [44, 78, 58, 96, 66];
  return (
    <Panel w={560} h={340} fill={P.magenta}>
      <rect y={292} width={560} height={48} fill="#9c2f8a" />
      <ellipse cx={150} cy={282} rx={92} ry={8} fill="#7d2270" opacity={0.7} />
      <ellipse cx={412} cy={282} rx={92} ry={8} fill="#7d2270" opacity={0.7} />
      {/* The published page. */}
      <g transform="translate(62 60) rotate(-4)">
        <rect width={170} height={208} rx={12} fill={P.white} />
        <rect x={16} y={18} width={98} height={13} rx={6.5} fill={P.indigo} />
        <rect x={16} y={40} width={138} height={7} rx={3.5} fill={P.lilac} />
        <rect x={16} y={52} width={104} height={7} rx={3.5} fill={P.lilac} />
        {bars.map((h, k) => (
          <rect key={k} x={22 + k * 27} y={180 - h} width={19} height={h} rx={5} fill={P.violet} />
        ))}
        <rect x={16} y={180} width={138} height={6} rx={3} fill={P.indigo} />
      </g>
      {/* The same, from your own plate: its sky above, its bars below. */}
      <g transform="translate(330 60) rotate(4)">
        <rect width={170} height={208} rx={12} fill={P.pale} />
        <rect x={9} y={9} width={152} height={190} rx={8} fill={P.night} />
        <StarField seed={90} x={16} y={15} w={138} h={58} n={14} scale={0.8} twinkle={false} />
        <Flash x={118} y={40} r={3.6} />
        {bars.map((h, k) => (
          <rect
            key={k}
            className="ll-pic-blink"
            style={turn(k)}
            x={22 + k * 27}
            y={180 - h}
            width={19}
            height={h}
            rx={5}
            fill={P.cyan}
          />
        ))}
        <rect x={16} y={180} width={138} height={6} rx={3} fill={P.lilac} />
      </g>
      {/* They agree. */}
      <g className="ll-pic-pulse">
        <rect x={257} y={146} width={46} height={13} rx={6.5} fill={P.white} />
        <rect x={257} y={170} width={46} height={13} rx={6.5} fill={P.white} />
      </g>
    </Panel>
  );
}

/* 6. Add your findings to the project: a mosaic of plates that makes up the
   old sky, one place empty, and your plate dropping into it. */
function AddFindings() {
  const size = 78;
  const pitch = 86;
  const x0 = 69;
  const y0 = 45;
  const gap = { col: 3, row: 1 };
  const slot = { x: x0 + gap.col * pitch, y: y0 + gap.row * pitch };
  const hover = { dx: 30, dy: -44 };
  return (
    <Panel w={560} h={340} fill={P.indigo}>
      <Glow x={280} y={170} r={330} tone="violet" opacity={0.8} />
      {Array.from({ length: 15 }, (_, i) => {
        const col = i % 5;
        const row = Math.floor(i / 5);
        if (col === gap.col && row === gap.row) return null;
        return (
          <Glass
            key={i}
            x={x0 + col * pitch}
            y={y0 + row * pitch}
            w={size}
            seed={100 + i * 7}
            stars={8}
            frame={P.lilac}
          />
        );
      })}
      {/* The empty place. */}
      <rect x={slot.x} y={slot.y} width={size} height={size} rx={8} fill={P.night} opacity={0.55} />
      <rect
        x={slot.x + 2}
        y={slot.y + 2}
        width={size - 4}
        height={size - 4}
        rx={7}
        fill="none"
        stroke={P.pale}
        strokeWidth={2.5}
        strokeLinecap="round"
        strokeDasharray="4 8"
        opacity={0.8}
      />
      {/* Your plate, with its find, coming down into it. */}
      <g className="ll-pic-slide" style={travel(-hover.dx, -hover.dy)}>
        <Glow
          x={slot.x + hover.dx + size / 2}
          y={slot.y + hover.dy + size / 2}
          r={84}
          tone="gold"
        />
        <Glass
          x={slot.x + hover.dx}
          y={slot.y + hover.dy}
          w={size}
          seed={77}
          stars={8}
          frame={P.cream}
        >
          <Flash x={48} y={31} r={4} />
        </Glass>
      </g>
    </Panel>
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

/* The archive -------------------------------------------------------------- */

/**
 * Beside "A sky we can never photograph again": a cabinet of drawers, one
 * pulled out and full of plates in paper sleeves, one sleeve spotted with
 * mould and one bare plate cracked across. A plate lifted out of the drawer
 * glows: its 1950 sky clean but for one flash.
 */
export function ArchivePicture() {
  const tabs = [P.coral, P.cyan, P.pink, P.teal, P.coral, P.cyan];
  return (
    <Panel w={480} h={560} fill={P.deep}>
      <Glow x={240} y={140} r={320} tone="violet" opacity={0.9} />
      {/* The cabinet. */}
      <rect y={298} width={480} height={262} fill={P.night} />
      {Array.from({ length: 9 }, (_, i) => {
        const x = 14 + (i % 3) * 154;
        const y = 310 + Math.floor(i / 3) * 84;
        return (
          <g key={i}>
            <rect x={x} y={y} width={144} height={72} rx={10} fill={P.indigo} />
            <rect x={x + 50} y={y + 42} width={44} height={10} rx={5} fill={P.violet} />
            <rect
              x={x + 54}
              y={y + 16}
              width={36}
              height={13}
              rx={3}
              fill={P.lilac}
              opacity={0.45}
            />
          </g>
        );
      })}
      {/* The open drawer: its inside, the sleeves standing in it, its front. */}
      <path d="M166 312H314L360 382H120Z" fill="#120a3c" />
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const top = 300 - (5 - i) * 9;
        const x = 138 + (i % 2) * 5;
        return (
          <g key={i}>
            <rect
              x={x + 16 + ((i * 53) % 140)}
              y={top - 8}
              width={32}
              height={16}
              rx={4}
              fill={tabs[i]}
            />
            <rect
              x={x}
              y={top}
              width={204 - (i % 2) * 10}
              height={100}
              rx={5}
              fill={i % 2 ? '#f3d98f' : P.cream}
            />
          </g>
        );
      })}
      {/* Mould on the front sleeve. */}
      <g fill="#2f9c86" opacity={0.85}>
        <circle cx={170} cy={332} r={9} />
        <circle cx={187} cy={346} r={6} />
        <circle cx={158} cy={348} r={4.5} />
        <circle cx={182} cy={322} r={3.5} />
      </g>
      {/* A bare plate, cracked across. */}
      <g transform="translate(262 290) rotate(8)">
        <Glass x={0} y={0} w={80} seed={9} stars={8} frame={P.lilac} />
        <path
          d="M10 4L30 26L23 42L46 58L40 80"
          fill="none"
          stroke={P.pale}
          strokeWidth={2.6}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        <path d="M30 26L44 20" fill="none" stroke={P.pale} strokeWidth={2} strokeLinecap="round" />
      </g>
      <ellipse cx={240} cy={506} rx={136} ry={10} fill="#000" opacity={0.4} />
      <rect x={116} y={372} width={248} height={128} rx={14} fill={P.violet} />
      <path d="M116 478H364V486Q364 500 350 500H130Q116 500 116 486Z" fill="#5733cc" />
      <rect x={204} y={438} width={72} height={16} rx={8} fill={P.pale} />
      <rect x={204} y={392} width={72} height={28} rx={5} fill={P.cream} />
      <rect x={213} y={401} width={42} height={4} rx={2} fill="#c9a94e" />
      <rect x={213} y={409} width={28} height={4} rx={2} fill="#c9a94e" />
      {/* The plate lifted out, and its light. */}
      <g opacity={0.85}>
        <Glow className="ll-beam" x={240} y={130} r={200} tone="white" />
      </g>
      <g className="ll-float">
        <g transform="rotate(-5 240 129)">
          <Glass x={135} y={24} w={210} seed={1950} stars={20} label="1950">
            <Flash className="ll-pic-pulse" x={138} y={86} r={6.5} />
            <DrawnRing x={138} y={86} r={24} width={3.5} />
          </Glass>
        </g>
      </g>
    </Panel>
  );
}
