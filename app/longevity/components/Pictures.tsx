import type { CSSProperties, ReactNode } from 'react';
import { cn } from '@/utils/styles';

/**
 * The page's small pictures: one for each figure in the row (`IdeaIcon`),
 * one for each direction in the list (`ItemPicture`) and one for each step
 * of the timeline (`TimelineIcon`). Every item gets its own; none is shared,
 * and none is a stock icon.
 *
 * They are drawn as a blueprint is: white line for what is there, a paler
 * blue for a second thing a picture has to tell apart, and the warm accent
 * only on the part that is repaired or renewed. The four figures in the row
 * are about where the limit stands, where nothing is renewed, so they use
 * the two blues and no accent. Each picture is drawn complete; where motion
 * is welcome one part runs a slow loop (`lv-pic-*` in longevity.css). They
 * are pictures of the idea, not of any result, and they carry no words: the
 * text beside each says what it is, so they are hidden from assistive
 * technology.
 */

export const INK = {
  fill: 'none',
  stroke: 'var(--lv-text)',
  strokeOpacity: 0.72,
  strokeWidth: 1.4,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;
export const FAINT = { ...INK, strokeOpacity: 0.3 } as const;
export const ACCENT = { ...INK, stroke: 'var(--lv-accent)', strokeOpacity: 1 } as const;
export const SECOND = { ...INK, stroke: 'var(--lv-ink-2)', strokeOpacity: 1 } as const;

/** A part's turn in its picture's sequence, and how far a sliding part travels. */
const turn = (i: number) => ({ '--i': i }) as CSSProperties;
export const travel = (dx: number, dy = 0) =>
  ({ '--dx': `${dx}px`, '--dy': `${dy}px` }) as CSSProperties;

const round = (n: number) => Math.round(n * 10) / 10;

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
        <radialGradient id="lv-glow">
          <stop offset="0" stopColor="var(--lv-accent)" stopOpacity="0.6" />
          <stop offset="1" stopColor="var(--lv-accent)" stopOpacity="0" />
        </radialGradient>
      </defs>
    </svg>
  );
}

const Glow = ({ x, y, r }: { x: number; y: number; r: number }) => (
  <circle cx={x} cy={y} r={r} fill="url(#lv-glow)" />
);

/* A small kit, so the pictures are drawn in one hand ------------------------ */

/** A standing person, feet on y = 98. */
const Person = ({ x }: { x: number }) => (
  <g {...INK}>
    <circle cx={x} cy={38} r={6} />
    <path d={`M${x} 44V72M${x - 10} 54H${x + 10}M${x} 72L${x - 7} 98M${x} 72L${x + 7} 98`} />
  </g>
);

/** A mouse seen from the side, nose to the right; its feet are 48 below `y` at full size. */
const Mouse = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} {...INK} strokeWidth={1.4 / s}>
    <path d="M10 40C4 22 26 8 50 12C62 14 70 18 76 24L92 36Q95 40 90 41L74 42H18Q11 42 10 40Z" />
    <circle cx={66} cy={15} r={7.5} />
    <circle cx={80} cy={29} r={1.4} fill="var(--lv-text)" fillOpacity={0.75} stroke="none" />
    <path d="M26 42V48H32M62 42V48H68" />
    <path d="M10 38C-6 44-10 28-22 34" />
  </g>
);

/** A kidney, centred on (x, y): a bean with its notch to the left. */
const KIDNEY = 'M1-10C7-10 10-5 10 0C10 6 6 10 0 10C-4 10-6 7-4 3.5C-3 1-3-1-4-3.5C-6-7-4-10 1-10Z';
function Kidney({
  x,
  y,
  s = 1,
  ...rest
}: { x: number; y: number; s?: number } & React.SVGProps<SVGPathElement>) {
  return <path d={KIDNEY} transform={`translate(${x} ${y}) scale(${s})`} {...rest} />;
}

/** A closed, slightly uneven outline round (cx, cy): a cell's wall, smooth or worn. */
function wall(cx: number, cy: number, r: number, wave: number, points: number): string {
  const at = (i: number): [number, number] => {
    const a = (i / points) * Math.PI * 2;
    const reach = r + (i % 2 === 0 ? wave : -wave);
    return [cx + Math.cos(a) * reach, cy + Math.sin(a) * reach];
  };
  const mid = (i: number): [number, number] => {
    const [x1, y1] = at(i);
    const [x2, y2] = at(i + 1);
    return [(x1 + x2) / 2, (y1 + y2) / 2];
  };
  const [sx, sy] = mid(0);
  let d = `M${round(sx)} ${round(sy)}`;
  for (let i = 1; i <= points; i++) {
    const [px, py] = at(i);
    const [mx, my] = mid(i);
    d += `Q${round(px)} ${round(py)} ${round(mx)} ${round(my)}`;
  }
  return `${d}Z`;
}

/** One strand of a helix running right from (x, y): `sign` picks which of the two. */
function strand(x: number, y: number, length: number, swing: number, turns: number, sign: 1 | -1) {
  const steps = Math.round(length / 2);
  let d = '';
  for (let i = 0; i <= steps; i++) {
    const px = x + (i / steps) * length;
    const py = y + sign * Math.sin((i / steps) * Math.PI * 2 * turns) * swing;
    d += `${i === 0 ? 'M' : 'L'}${round(px)} ${round(py)}`;
  }
  return d;
}

/** The rungs between the two strands, left out where the strands cross. */
function rungs(x: number, y: number, length: number, swing: number, turns: number, count: number) {
  let d = '';
  for (let i = 0; i <= count; i++) {
    const wave = Math.sin((i / count) * Math.PI * 2 * turns);
    if (Math.abs(wave) < 0.4) continue;
    const px = round(x + (i / count) * length);
    d += `M${px} ${round(y - wave * swing)}V${round(y + wave * swing)}`;
  }
  return d;
}

/* Items -------------------------------------------------------------------- */

/* 1. Measure how old a body really is: a person, a sample, the marks on
   their DNA, and a dial whose hand turns back to a younger reading. */
function Measure() {
  const cx = 230;
  const cy = 64;
  const ticks = Array.from({ length: 12 }, (_, k) => {
    const a = (k / 12) * Math.PI * 2;
    return `M${round(cx + Math.cos(a) * 25)} ${round(cy + Math.sin(a) * 25)}L${round(cx + Math.cos(a) * 29.5)} ${round(cy + Math.sin(a) * 29.5)}`;
  }).join('');
  return (
    <Frame>
      <path d="M24 104H256" {...FAINT} />
      <Person x={42} />
      <path d="M52 55C62 50 70 58 80 55" {...FAINT} strokeDasharray="2 5" />
      <path d="M83 42V82Q83 90 90 90Q97 90 97 82V42M80 42H100" {...INK} />
      <path d="M83 64H97" {...FAINT} />
      <path d={rungs(114, 66, 66, 10, 2, 22)} {...FAINT} />
      <path d={strand(114, 66, 66, 10, 2, 1)} {...INK} />
      <path d={strand(114, 66, 66, 10, 2, -1)} {...INK} />
      {[
        [122.3, 56, -1],
        [138.8, 76, 1],
        [155.3, 56, -1],
        [171.8, 76, 1],
      ].map(([x, y, up]) => (
        <g key={x}>
          <path d={`M${x} ${y}V${y + up * 8}`} {...SECOND} />
          <circle cx={x} cy={y + up * 10} r={2.2} fill="var(--lv-ink-2)" />
        </g>
      ))}
      <circle cx={cx} cy={cy} r={32} {...INK} />
      <path d={ticks} {...FAINT} />
      <path
        d="M245.4 45.6A24 24 0 0 0 209.2 52"
        {...ACCENT}
        strokeOpacity={0.45}
        strokeDasharray="2 4"
      />
      <Glow x={cx} y={cy} r={14} />
      <path
        className="lv-pic-turn"
        style={{ transformOrigin: `${cx}px ${cy}px`, '--turn': '-70deg' } as CSSProperties}
        d={`M${cx} ${cy}L245.4 45.6`}
        {...ACCENT}
        strokeWidth={2}
      />
      <circle cx={cx} cy={cy} r={2.6} fill="var(--lv-accent)" />
    </Frame>
  );
}

/* 2. Clear out worn-out cells: a mouse, and a patch of its tissue seen close.
   The worn cells are ragged and faint; healthy ones take their place in turn. */
function Clear() {
  const cx = 214;
  const cy = 62;
  const around = Array.from({ length: 6 }, (_, k) => {
    const a = ((-90 + k * 60) * Math.PI) / 180;
    return { k, x: round(cx + Math.cos(a) * 25), y: round(cy + Math.sin(a) * 25) };
  });
  return (
    <Frame>
      <path d="M20 104H150" {...FAINT} />
      <Mouse x={38} y={56} />
      <circle cx={84} cy={80} r={5} {...INK} />
      <path d="M89 78L171 66" {...FAINT} strokeDasharray="2 5" />
      <circle cx={cx} cy={cy} r={44} {...INK} />
      <circle cx={cx} cy={cy} r={10.5} {...INK} />
      <circle cx={cx} cy={cy} r={2} fill="var(--lv-text)" fillOpacity={0.7} />
      {around.map(({ k, x, y }) =>
        k % 2 === 1 ? (
          <g key={k}>
            <circle cx={x} cy={y} r={10.5} {...INK} />
            <circle cx={x} cy={y} r={2} fill="var(--lv-text)" fillOpacity={0.7} />
          </g>
        ) : (
          <g key={k}>
            <path d={wall(x, y, 10.5, 1.9, 12)} {...FAINT} strokeDasharray="2.5 3" />
            <g className="lv-pic-blink" style={turn(k / 2)}>
              <Glow x={x} y={y} r={15} />
              <circle cx={x} cy={y} r={10.5} {...ACCENT} strokeWidth={1.6} />
              <circle cx={x} cy={y} r={2.2} fill="var(--lv-accent)" />
            </g>
          </g>
        )
      )}
    </Frame>
  );
}

/* 3. Reset a cell to a younger state: a worn cell, the four genes passing
   along, and the same cell smooth again with its nucleus renewed. */
function Reset() {
  return (
    <Frame>
      <path d={wall(58, 62, 29, 2.6, 16)} {...INK} />
      <path d={wall(55, 60, 10, 1.6, 10)} {...INK} />
      <path d="M72 50l4 3M70 76l5-2M40 74l4 1M44 46l3 3" {...FAINT} />
      <path d="M100 62H176M170 56L177 62L170 68" {...FAINT} />
      {[112, 128, 144, 160].map((x, i) => (
        <circle
          key={x}
          className="lv-pic-blink"
          style={turn(i)}
          cx={x}
          cy={62}
          r={5}
          fill="var(--lv-ink-2)"
        />
      ))}
      <circle cx={222} cy={62} r={29} {...INK} />
      <path d="M236 48a4 2.4 30 1 0 .1 0M204 74a4 2.4-20 1 0 .1 0" {...FAINT} />
      <g className="lv-pic-pulse">
        <Glow x={220} y={62} r={20} />
        <circle cx={220} cy={62} r={10.5} {...ACCENT} strokeWidth={1.8} />
        <circle cx={218} cy={60} r={3} fill="var(--lv-accent)" />
      </g>
    </Frame>
  );
}

/* 4. Replace an organ that has failed: a pig, a person, and a kidney on its
   way from one to the other. */
function Replace() {
  return (
    <Frame>
      <path d="M16 104H264" {...FAINT} />
      <g transform="translate(20 42)" {...INK}>
        <path d="M8 34C4 14 30 6 52 8C70 9 80 16 84 26L96 30Q100 34 96 38L84 40C80 46 70 48 60 48H24C14 48 9 42 8 34Z" />
        <path d="M96 30V38M74 12L80 2L85 15" />
        <circle cx={83} cy={25} r={1.4} fill="var(--lv-text)" fillOpacity={0.75} stroke="none" />
        <path d="M22 48V56M34 48V56M58 48V56M68 48V56" />
        <path d="M8 30C0 30 0 22 5 22C9 22 8 27 4 27" />
      </g>
      <Person x={236} />
      <path d="M96 62C128 26 196 28 228 56" {...FAINT} strokeDasharray="2 5" />
      <g className="lv-pic-slide" style={travel(46, 9)}>
        <Glow x={150} y={37} r={20} />
        <Kidney x={150} y={37} s={1.25} {...ACCENT} strokeWidth={1.3} fill="var(--lv-ground-2)" />
      </g>
    </Frame>
  );
}

/* 5. Store an organ, then bring it back: a kidney cold in its flask, and the
   same kidney warm again inside the coil that rewarms it. */
function Store() {
  return (
    <Frame>
      <path d="M26 104H256" {...FAINT} />
      <path d="M40 42Q40 36 46 36H84Q90 36 90 42V98Q90 104 84 104H46Q40 104 40 98Z" {...INK} />
      <path d="M53 36V27H77V36M49 27H81" {...INK} />
      <path
        className="lv-pic-drift"
        d="M60 21C56 16 64 13 60 8M70 22C67 18 73 16 70 12"
        {...FAINT}
      />
      <circle cx={65} cy={70} r={18} {...FAINT} />
      <Kidney x={65} y={70} s={0.95} {...SECOND} />
      <path d="M47 46v6M44 49h6M82 88v6M79 91h6M84 50v4M82 52h4" {...SECOND} strokeWidth={1.1} />
      <path d="M104 66H146M140 60L147 66L140 72" {...FAINT} strokeDasharray="2 5" />
      {[40, 56, 72, 88].map((y) => (
        <ellipse key={y} cx={204} cy={y} rx={38} ry={8} {...INK} />
      ))}
      <path d="M242 40H258M242 88H258" {...INK} />
      <g className="lv-pic-pulse">
        <Glow x={204} y={64} r={30} />
        <Kidney x={204} y={64} s={1.7} {...ACCENT} strokeWidth={1} fill="var(--lv-ground-2)" />
      </g>
    </Frame>
  );
}

/* 6. Borrow from animals that age slowly: a Greenland shark, and one of its
   protections, a length of DNA, on its way to a mouse. */
function Borrow() {
  return (
    <Frame>
      <g className="lv-pic-drift">
        <path
          d="M22 50C30 39 52 33 78 33L96 33L103 21L114 33C132 35 150 39 166 43L173 37L178 45L188 43L206 19C204 33 200 41 196 47C200 53 204 61 204 73L186 51C176 55 160 59 146 60L140 69L132 61C112 63 96 63 84 62L75 77L66 61C48 61 30 59 22 50Z"
          {...INK}
        />
        <path d="M27 53C32 56 38 56 42 54" {...INK} />
        <circle cx={41} cy={46} r={1.6} fill="var(--lv-text)" fillOpacity={0.75} />
        <path d="M58 41V53M63 41V54M68 42V54" {...FAINT} />
      </g>
      <path d="M118 66C122 82 134 92 148 95" {...FAINT} strokeDasharray="2 5" />
      <path d="M196 96L210 98" {...FAINT} strokeDasharray="2 5" />
      <g className="lv-pic-pulse">
        <Glow x={172} y={95} r={24} />
        <path
          d={rungs(152, 95, 40, 6, 1.5, 14)}
          {...ACCENT}
          strokeOpacity={0.55}
          strokeWidth={1.1}
        />
        <path d={strand(152, 95, 40, 6, 1.5, 1)} {...ACCENT} strokeWidth={1.6} />
        <path d={strand(152, 95, 40, 6, 1.5, -1)} {...ACCENT} strokeWidth={1.6} />
      </g>
      <path d="M210 108H268" {...FAINT} />
      <Mouse x={226} y={84} s={0.5} />
    </Frame>
  );
}

/* 7. Link the brain to a machine: a head with an array on the brain, and a
   screen where the words the person tries to say write themselves. */
function Link() {
  return (
    <Frame>
      <path
        d="M58 106V94C50 92 42 84 40 72C32 50 44 26 70 24C92 23 104 38 104 54C104 58 103 60 104 62L111 72Q112 75 108 75H106V80Q107 83 104 84Q106 87 103 89V94Q103 100 96 100H86V106"
        {...INK}
      />
      <path
        d="M50 60C44 48 50 34 66 31C82 28 96 36 97 48C98 56 92 62 84 62C80 68 70 68 66 63C60 66 53 65 50 60Z"
        {...FAINT}
        strokeOpacity={0.5}
      />
      <path
        d="M58 44C64 40 68 46 74 42M62 54C68 50 74 56 80 51M80 38C84 40 86 44 90 44"
        {...FAINT}
      />
      <rect x={70} y={17} width={16} height={6} rx={1.5} {...SECOND} />
      <path d="M73 23V34M78 23V36M83 23V34" {...SECOND} strokeWidth={1.1} />
      <path d="M88 19C112 2 152 8 168 34" {...FAINT} strokeDasharray="2 5" />
      <rect x={166} y={28} width={90} height={60} rx={7} {...INK} />
      <path d="M211 88V98M193 102H229" {...INK} />
      <Glow x={206} y={52} r={26} />
      <path className="lv-pic-draw" pathLength={1} d="M180 46H242" {...ACCENT} strokeWidth={2} />
      <path
        className="lv-pic-draw"
        style={turn(2)}
        pathLength={1}
        d="M180 58H228"
        {...ACCENT}
        strokeWidth={2}
      />
      <path d="M180 70H206" {...FAINT} strokeWidth={2} />
    </Frame>
  );
}

/** The picture for item `n` of the list. */
export function ItemPicture({ n }: { n: number }) {
  switch (n) {
    case 1:
      return <Measure />;
    case 2:
      return <Clear />;
    case 3:
      return <Reset />;
    case 4:
      return <Replace />;
    case 5:
      return <Store />;
    case 6:
      return <Borrow />;
    default:
      return <Link />;
  }
}

/* The row ------------------------------------------------------------------ */

/* Flat shapes in the blueprint's two blues: white line and a pale blue fill,
   the paler blue solid on the one part the figure is about. */
const FLAT = { ...INK, strokeWidth: 2.2, strokeOpacity: 0.85 } as const;
const WASH = { fill: 'var(--lv-ink-2)', fillOpacity: 0.26 } as const;
const SOLID = { fill: 'var(--lv-ink-2)' } as const;

/* 122: a cake with more candles than it has room for, one flame flickering. */
function Record() {
  const candles = [17, 23.5, 30, 36.5, 43, 49.5];
  return (
    <>
      <path d="M6 57H58" {...FLAT} />
      <rect x={12} y={37} width={42} height={20} rx={3} {...WASH} />
      <rect x={12} y={37} width={42} height={20} rx={3} {...FLAT} />
      <path
        d="M12 45Q17.3 50 22.5 45T33 45T43.5 45T54 45"
        {...FLAT}
        strokeWidth={1.6}
        strokeOpacity={0.6}
      />
      {candles.map((x, i) => (
        <g key={x}>
          <path d={`M${x} 37V25`} {...FLAT} />
          <path
            className={i === 2 ? 'lv-pic-pulse' : undefined}
            d={`M${x} 21C${x - 3.4} 17 ${x - 1.4} 12 ${x} 8.5C${x + 1.4} 12 ${x + 3.4} 17 ${x} 21Z`}
            {...SOLID}
          />
        </g>
      ))}
    </>
  );
}

/* 2×: three generations standing together, the eldest the one who is new. */
function Doubled() {
  return (
    <>
      <path d="M5 58H59" {...FLAT} strokeOpacity={0.45} />
      <circle cx={13} cy={37} r={4.4} {...FLAT} />
      <path d="M8.5 58V49Q8.5 44 13 44Q17.5 44 17.5 49V58" {...FLAT} />
      <circle cx={30} cy={18} r={5.6} {...FLAT} />
      <path d="M24 58V33Q24 26.5 30 26.5Q36 26.5 36 33V58" {...FLAT} />
      <g className="lv-pic-pulse">
        <circle cx={47} cy={23} r={5.4} {...SOLID} />
        <path d="M41.5 58V38Q41.5 31 47.5 31Q53 31 53 38V58Z" {...SOLID} />
      </g>
      <path d="M53 40L58 44V58" {...FLAT} />
    </>
  );
}

/* 9.6: a person in a hospital bed, a drip beside them. */
function Gap() {
  return (
    <>
      <path d="M6 30V56M6 47H58M58 41V56" {...FLAT} />
      <rect x={8} y={39} width={48} height={8} rx={2} {...WASH} />
      <circle cx={16} cy={33} r={4.6} {...FLAT} />
      <path d="M23 39C27 30 46 30 54 39Z" {...WASH} />
      <path d="M23 39C27 30 46 30 54 39" {...FLAT} />
      <path d="M43 31V10H49" {...FLAT} strokeOpacity={0.6} />
      <rect x={45.5} y={10} width={8} height={11} rx={2} {...SOLID} />
      <path d="M49.5 21V30" {...FLAT} strokeWidth={1.4} strokeOpacity={0.6} />
      <circle className="lv-pic-blink" cx={49.5} cy={26} r={1.8} {...SOLID} />
    </>
  );
}

/* 105: a ladder up to a ceiling that may, or may not, give. */
function Ceiling() {
  return (
    <>
      <path d="M22 59L27.5 17M42 59L36.5 17" {...FLAT} />
      <path
        d="M26.6 24H37.4M25.5 32.5H38.5M24.4 41H39.6M23.3 49.5H40.7"
        {...FLAT}
        strokeWidth={1.8}
      />
      <path
        className="lv-pic-slide"
        style={travel(0, -5)}
        d="M7 11H57"
        stroke="var(--lv-ink-2)"
        strokeWidth={3.2}
        strokeLinecap="round"
        strokeDasharray="7 6"
        fill="none"
      />
    </>
  );
}

/**
 * The icon for one figure in the row, by its id. It sits inside a row item
 * whose `--n` is its place in the row, which the loops add to their delay,
 * so the icons play from left to right.
 */
export function IdeaIcon({ id }: { id: string }) {
  let picture: ReactNode;
  switch (id) {
    case 'record':
      picture = <Record />;
      break;
    case 'doubled':
      picture = <Doubled />;
      break;
    case 'gap':
      picture = <Gap />;
      break;
    default:
      picture = <Ceiling />;
  }
  return (
    <svg viewBox="0 0 64 64" aria-hidden className="h-[76px] w-[76px] shrink-0">
      {picture}
    </svg>
  );
}

/* The timeline ------------------------------------------------------------- */

const LINE = { ...INK, strokeWidth: 1.6 } as const;
const MARK = { ...LINE, stroke: 'var(--lv-mark)', strokeOpacity: 1, strokeWidth: 2.2 } as const;

/**
 * The picture for step `step` (0 to 3) of the timeline: an application sent,
 * weighed, asked about and decided, and work funded. The mark colour lights
 * on each in turn along the track. These four are a set that may stay where a
 * step's words match its picture; redraw any step whose words say something
 * else, in the page's own hand.
 */
export function TimelineIcon({ step, className }: { step: number; className?: string }) {
  const lit = { className: 'lv-pic-blink', style: turn(step) };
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
      <circle cx={27} cy={31} r={1.2} fill="var(--lv-text)" fillOpacity={0.7} />
      <g {...lit}>
        <circle cx={48} cy={45} r={10} {...MARK} fill="var(--lv-ground)" />
        <path d="M43.5 45L47 48.5L53 41.5" {...MARK} />
      </g>
    </g>,
    // Funded: a flask, filled.
    <g key="funded">
      <path
        {...lit}
        d="M21.5 37H42.5L48 46Q51 53 43 53H21Q13 53 16 46Z"
        fill="var(--lv-mark)"
        fillOpacity={0.3}
        stroke="var(--lv-mark)"
        strokeWidth={1.6}
      />
      <path d="M25 10H39M28 10V25L16 46Q13 53 21 53H43Q51 53 48 46L36 25V10" {...LINE} />
    </g>,
  ];
  return (
    <svg viewBox="0 0 64 64" aria-hidden className={cn('block', className)}>
      {pictures[step] ?? pictures[pictures.length - 1]}
    </svg>
  );
}
