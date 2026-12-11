import type { CSSProperties, ReactNode } from 'react';
import { cn } from '@/utils/styles';

/**
 * The page's small pictures: one for each finding in the row (`IdeaIcon`),
 * one for each award in the list (`ItemPicture`) and one for each step of
 * the timeline (`TimelineIcon`). Every item gets its own; none is shared,
 * and none is a stock icon.
 *
 * They are the hero's own cast, drawn small: a round porcelain mouse under
 * a glass bell jar, white if it has had nothing and marigold (the second
 * ink) if it has had epothilone B, with the anesthetic as violet (the
 * accent) vapor. Each is one idea acted out, in a bold outline with flat
 * fills. They are pictures of the experiment, not of any result, and they
 * carry no words: the text beside each says what it is, so they are hidden
 * from assistive technology.
 *
 * Each picture is a short story on one clock, `--eb-t`, which runs from 0 to
 * 1: every moving part takes its place from it (`ramp`, `during`). On its
 * own a picture rests at its telling moment; the card it sits in runs the
 * clock (`PictureStage`): from the start when it scrolls into view, and
 * again, faster, when the visitor touches it.
 */

/* The clock ---------------------------------------------------------------- */

const T = 'var(--eb-t)';
const f = (v: number) => String(Math.round(v * 1000) / 1000);
/** 0 until `a`, 1 from `b`, straight between. */
const ramp = (a: number, b: number) => `clamp(0, calc((${T} - ${f(a)}) / ${f(b - a)}), 1)`;
/** The same, eased at both ends: for a part that moves. */
const ease = (a: number, b: number) => {
  const r = ramp(a, b);
  return `calc(${r} * ${r} * (3 - 2 * ${r}))`;
};
/** 1 from `a` to `b` and 0 outside, taking `fade` to come and to go. */
const during = (a: number, b: number, fade = 0.035) =>
  `min(${ramp(a, a + fade)}, calc(1 - ${ramp(b, b + fade)}))`;
const css = (style: Record<string, string | number>) => style as CSSProperties;
/** Where a picture rests when nothing runs its clock: its telling moment. */
const rest = (t: number) => css({ '--eb-t': `var(--eb-play, ${t})` });
/** A line that draws itself as `share` goes from 0 to 1. Give the path `pathLength={1}`. */
const drawn = (share: string) =>
  css({ strokeDasharray: 1, strokeDashoffset: `calc((1 - ${share}) * 1px)` });

/* The colours -------------------------------------------------------------- */

const EDGE = 'color-mix(in srgb, var(--eb-text) 86%, var(--eb-ground-2))';
const OUT = {
  stroke: EDGE,
  strokeWidth: 2.2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;
/** A lighter line, for a crease or a ruled line inside a shape. */
const FINE = { ...OUT, fill: 'none', strokeWidth: 1.5, strokeOpacity: 0.4 } as const;
const WHITE = 'var(--eb-sheet)';
const LILAC = 'color-mix(in srgb, var(--eb-accent) 16%, var(--eb-sheet))';
const VIOLET = 'var(--eb-accent)';
const MARI = 'color-mix(in srgb, var(--eb-ink-2) 48%, var(--eb-sheet))';
const GOLD = 'color-mix(in srgb, var(--eb-ink-2) 86%, var(--eb-sheet))';
const SLATE = 'color-mix(in srgb, var(--eb-mark) 58%, var(--eb-sheet))';
const DUSK = 'color-mix(in srgb, var(--eb-mark) 88%, var(--eb-text))';
const MARK = 'var(--eb-mark)';
const GLASS = 'rgb(255 255 255 / 0.26)';
const SHADOW = 'rgb(var(--eb-text-rgb) / 0.1)';
const TRACK = 'rgb(var(--eb-text-rgb) / 0.13)';
/** What a cell swims in. */
const WATER = 'color-mix(in srgb, var(--eb-accent) 7%, var(--eb-sheet))';
/** The one colour the page's inks cannot make: the pink of a mouse's ears and nose. */
const PINK = '#e9a3b6';

/** What a mouse has had: nothing, epothilone B, or its sister drug epothilone D. */
type Coat = 'plain' | 'given' | 'sister';
const COAT: Record<Coat, { body: string; trim: string; ear: string }> = {
  plain: { body: WHITE, trim: PINK, ear: PINK },
  given: { body: MARI, trim: GOLD, ear: GOLD },
  sister: { body: SLATE, trim: DUSK, ear: DUSK },
};

/* The kit ------------------------------------------------------------------ */

/** A point `r` from (cx, cy), `deg` clockwise from twelve o'clock. */
const polar = (cx: number, cy: number, r: number, deg: number): [number, number] => [
  cx + r * Math.sin((deg * Math.PI) / 180),
  cy - r * Math.cos((deg * Math.PI) / 180),
];
/** An arc round (cx, cy), clockwise from `from` degrees to `to`. */
const arc = (cx: number, cy: number, r: number, from: number, to: number) => {
  const [x0, y0] = polar(cx, cy, r, from);
  const [x1, y1] = polar(cx, cy, r, to);
  return `M${f(x0)} ${f(y0)}A${r} ${r} 0 ${to - from > 180 ? 1 : 0} 1 ${f(x1)} ${f(y1)}`;
};

/** The soft shadow a thing stands on. */
const Shadow = ({ x, y, w }: { x: number; y: number; w: number }) => (
  <ellipse cx={x} cy={y} rx={w / 2} ry={Math.max(2, w * 0.05)} fill={SHADOW} />
);

/** A tail: a curl in the coat's trim, with the outline round it. */
const Tail = ({ d, colour }: { d: string; colour: string }) => (
  <>
    <path d={d} fill="none" stroke={EDGE} strokeWidth={5.4} strokeLinecap="round" />
    <path d={d} fill="none" stroke={colour} strokeWidth={2} strokeLinecap="round" />
  </>
);

/** A mouse that is up blinks twice in a story. */
const BLINK = `max(${during(0.2, 0.206, 0.012)}, ${during(0.52, 0.526, 0.012)})`;

/** A mouse sitting up, seen from the front, its feet on (0, 0): about 34 wide and 41 tall. A rat's ears are smaller. */
function Sitting({ coat, rat }: { coat: Coat; rat?: boolean }) {
  const { body, trim, ear } = COAT[coat];
  const r = rat ? 5 : 7;
  return (
    <g>
      <Tail d="M9 -4C18 -4 21 -9 17 -14" colour={trim} />
      <path
        d="M-11 -3C-13 -12 -9 -23 0 -23C9 -23 13 -12 11 -3C10 0 -10 0 -11 -3Z"
        fill={body}
        {...OUT}
      />
      <ellipse cx={-5.6} cy={-1.2} rx={4} ry={2.4} fill={trim} {...OUT} strokeWidth={1.6} />
      <ellipse cx={5.6} cy={-1.2} rx={4} ry={2.4} fill={trim} {...OUT} strokeWidth={1.6} />
      {[-1, 1].map((side) => (
        <g key={side}>
          <circle cx={side * 10.4} cy={-33.6} r={r} fill={body} {...OUT} />
          <circle cx={side * 10.4} cy={-33.6} r={r * 0.52} fill={ear} />
        </g>
      ))}
      <ellipse cx={0} cy={-25} rx={11.6} ry={10} fill={body} {...OUT} />
      <g className="eb-pic-centre" style={css({ transform: `scaleY(calc(1 - ${BLINK} * 0.88))` })}>
        <circle cx={-4.7} cy={-25.6} r={1.9} fill={EDGE} />
        <circle cx={4.7} cy={-25.6} r={1.9} fill={EDGE} />
        <circle cx={-4.1} cy={-26.3} r={0.6} fill="#fff" />
        <circle cx={5.3} cy={-26.3} r={0.6} fill="#fff" />
      </g>
      <ellipse cx={0} cy={-20.8} rx={1.8} ry={1.35} fill={coat === 'plain' ? PINK : EDGE} />
    </g>
  );
}

/** The same mouse curled up asleep on (0, 0): about 38 wide and 20 tall. */
function Curled({ coat }: { coat: Coat }) {
  const { body, trim, ear } = COAT[coat];
  return (
    <g>
      <Tail d="M-13 -4C-21 -2 -18 4 -6 1.5" colour={trim} />
      <ellipse cx={-2} cy={-8.6} rx={15.5} ry={8.6} fill={body} {...OUT} />
      <circle cx={3.4} cy={-14.6} r={5.2} fill={body} {...OUT} />
      <circle cx={3.4} cy={-14.6} r={2.7} fill={ear} />
      <circle cx={15} cy={-12.2} r={5.2} fill={body} {...OUT} />
      <circle cx={15} cy={-12.2} r={2.7} fill={ear} />
      <ellipse cx={9.4} cy={-7} rx={9.4} ry={7.4} fill={body} {...OUT} />
      <path
        d="M4.2 -7.6q2 2 4 0M10.8 -6.9q2 2 4 0"
        fill="none"
        stroke={EDGE}
        strokeWidth={1.5}
        strokeLinecap="round"
      />
      <ellipse cx={9.8} cy={-2.8} rx={1.7} ry={1.25} fill={coat === 'plain' ? PINK : EDGE} />
    </g>
  );
}

/**
 * A mouse standing on (x, y). With `asleep` it nods, curls up and sleeps
 * from the first of those moments of the picture's clock to the second.
 */
function Mouse({
  x,
  y,
  size = 1,
  coat,
  rat,
  asleep,
}: {
  x: number;
  y: number;
  size?: number;
  coat: Coat;
  rat?: boolean;
  asleep?: [number, number];
}) {
  const out = asleep ? during(asleep[0], asleep[1], 0.018) : '0';
  const nod = asleep ? during(asleep[0] - 0.07, asleep[1], 0.07) : '0';
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      <g style={css({ opacity: `calc(1 - ${out})` })}>
        <g
          className="eb-pic-foot"
          style={css({
            transform: `translateY(calc(${nod} * 1.5px)) scaleY(calc(1 - ${nod} * 0.12))`,
          })}
        >
          <g className="eb-pic-foot eb-pic-look">
            <g className="eb-pic-foot eb-pic-breath">
              <Sitting coat={coat} rat={rat} />
            </g>
          </g>
        </g>
      </g>
      {asleep && (
        <g style={css({ opacity: out })}>
          <g className="eb-pic-foot eb-pic-sleep">
            <Curled coat={coat} />
          </g>
        </g>
      )}
    </g>
  );
}

/**
 * A glass bell jar on its foot, the middle of the foot's top on (x, y): the
 * hero's jar. Its foot and knob are marigold when its mouse has had the
 * drug. Violet vapor fills it between the two moments of `vapor`. What
 * stands in it is drawn with its feet on (0, -1).
 */
function Jar({
  x,
  y,
  w,
  h,
  given,
  vapor,
  children,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  given?: boolean;
  vapor?: [number, number];
  children?: ReactNode;
}) {
  const r = w / 2;
  const dome = `M${-r} 0V${-(h - r)}A${r} ${r} 0 0 1 ${r} ${-(h - r)}V0Z`;
  return (
    <g transform={`translate(${x} ${y})`}>
      <Shadow x={0} y={8} w={w + 22} />
      <g className="eb-pic-lift">
        <rect
          x={-r - 6}
          y={-1}
          width={w + 12}
          height={7.5}
          rx={3.75}
          fill={given ? MARI : WHITE}
          {...OUT}
        />
        {/* The vapor is behind the mouse, with a thin veil of it in front, so
            the mouse keeps its colour, as it does in the hero. */}
        {vapor && (
          <path
            d={dome}
            fill={VIOLET}
            style={css({ opacity: `calc(${during(vapor[0], vapor[1], 0.07)} * 0.36)` })}
          />
        )}
        {children}
        {vapor && (
          <path
            d={dome}
            fill={VIOLET}
            style={css({ opacity: `calc(${during(vapor[0], vapor[1], 0.07)} * 0.1)` })}
          />
        )}
        <path d={dome} fill={GLASS} {...OUT} />
        <path
          d={`M${f(-r + 5.5)} ${f(-(h - r) + 3)}Q${f(-r + 5.5)} ${f(-(h - r) - r * 0.46)} ${f(-r * 0.42)} ${f(-h + 5.5)}`}
          fill="none"
          stroke="#fff"
          strokeWidth={2.6}
          strokeLinecap="round"
          strokeOpacity={0.9}
        />
        <circle cx={0} cy={-h - 3} r={3.3} fill={given ? MARI : WHITE} {...OUT} />
      </g>
    </g>
  );
}

/**
 * A stopwatch face round (cx, cy), with a stud on its bezel at `mark`
 * degrees: where a mouse that has had nothing goes under. Its arcs and its
 * hand are its children.
 */
function Dial({
  cx,
  cy,
  r,
  mark,
  children,
}: {
  cx: number;
  cy: number;
  r: number;
  mark?: number;
  children?: ReactNode;
}) {
  const at = mark ?? 0;
  const [sx, sy] = polar(cx, cy, r + 4.4, at);
  const [nx0, ny0] = polar(cx, cy, r - 10, at);
  const [nx1, ny1] = polar(cx, cy, r - 3, at);
  return (
    <g>
      <Shadow x={cx} y={cy + r + 6} w={r * 1.5} />
      <rect x={cx - 3.6} y={cy - r - 7} width={7.2} height={7} rx={1.8} fill={LILAC} {...OUT} />
      <circle cx={cx} cy={cy} r={r} fill={WHITE} {...OUT} />
      {children}
      {mark !== undefined && (
        <>
          <path
            d={`M${f(nx0)} ${f(ny0)}L${f(nx1)} ${f(ny1)}`}
            fill="none"
            stroke={WHITE}
            strokeWidth={1.6}
          />
          <circle cx={f(sx)} cy={f(sy)} r={2.9} fill={EDGE} />
        </>
      )}
    </g>
  );
}

/** The dial's hand, turned `turn` (an angle in CSS) from twelve o'clock. */
const Hand = ({ cx, cy, r, turn }: { cx: number; cy: number; r: number; turn: string }) => (
  <>
    <g style={css({ transformOrigin: `${cx}px ${cy}px`, transform: `rotate(${turn})` })}>
      <path
        d={`M${cx} ${cy + 3.5}V${f(cy - r + 8)}`}
        fill="none"
        stroke={EDGE}
        strokeWidth={2.8}
        strokeLinecap="round"
      />
    </g>
    <circle cx={cx} cy={cy} r={2.6} fill={EDGE} />
  </>
);

/** A sweep of the dial's rim from `from` degrees to `to`, drawn as `share` goes from 0 to 1. */
const Sweep = ({
  cx,
  cy,
  r,
  from,
  to,
  colour,
  share,
  show,
}: {
  cx: number;
  cy: number;
  r: number;
  from: number;
  to: number;
  colour: string;
  share: string;
  show: string;
}) => (
  <path
    d={arc(cx, cy, r - 6.5, from, to)}
    pathLength={1}
    fill="none"
    stroke={colour}
    strokeWidth={5.4}
    style={css({ ...drawn(share), opacity: show })}
  />
);

/** A bar under a jar that fills to `to` of its length while its mouse stays awake, with the mark at `mark`. */
function Bar({
  x,
  y,
  w,
  colour,
  to,
  fill,
  mark,
}: {
  x: number;
  y: number;
  w: number;
  colour: string;
  to: number;
  /** The two moments between which it fills. */
  fill: [number, number];
  mark: number;
}) {
  const d = `M${x} ${y}H${x + w}`;
  return (
    <g>
      <path d={d} fill="none" stroke={TRACK} strokeWidth={5.6} strokeLinecap="round" />
      <path
        d={d}
        pathLength={1}
        fill="none"
        stroke={colour}
        strokeWidth={5.6}
        style={css({
          ...drawn(`${ramp(fill[0], fill[1])} * ${to}`),
          opacity: during(fill[0], 0.9, 0.03),
        })}
      />
      <path
        d={`M${f(x + w * mark)} ${y - 5.5}V${y + 5.5}`}
        fill="none"
        {...OUT}
        strokeWidth={2.2}
      />
    </g>
  );
}

/** A swimming cell: a smooth pear, its narrow end forward (to the right), about (0, 0). */
function Cell({ coat }: { coat: Coat }) {
  const { body, trim } = COAT[coat];
  return (
    <g>
      <path
        d="M-11 0C-11 -6.6 -4 -7.8 2.5 -6C7.6 -4.6 11 -2.4 11 0C11 2.4 7.6 4.6 2.5 6C-4 7.8 -11 6.6 -11 0Z"
        fill={body}
        {...OUT}
      />
      <ellipse cx={-3.6} cy={0.4} rx={3.6} ry={2.7} fill={coat === 'plain' ? LILAC : trim} />
      <path
        d="M-1 -4.4Q3 -4.6 6 -2.8"
        fill="none"
        stroke="#fff"
        strokeWidth={1.4}
        strokeLinecap="round"
      />
    </g>
  );
}

/** The wake behind a cell that is making way: two chevrons, behind (0, 0). */
const Wake = ({ colour, show }: { colour: string; show: string }) => (
  <path
    d="M-18 -4.4L-14.4 0L-18 4.4M-24.5 -3.2L-21.8 0L-24.5 3.2"
    fill="none"
    stroke={colour}
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    style={css({ opacity: show })}
  />
);

/* The frames ---------------------------------------------------------------- */

/** An item's picture: wide, to sit beside a few lines of text. */
function Frame({ at, children }: { at: number; children: ReactNode }) {
  return (
    <svg viewBox="0 0 280 124" className="eb-pic block h-auto w-full" style={rest(at)} aria-hidden>
      {children}
    </svg>
  );
}

/**
 * The pictures share nothing that needs defining; `page.tsx` still mounts
 * this once above every section, as every landing page does.
 */
export function PictureDefs() {
  return null;
}

/* The awards ---------------------------------------------------------------- */

/** How far apart two coins sit in a stack, and how thick one is. */
const COIN = { rx: 23, ry: 6.2, step: 5.6, thick: 4 };
/** The share of the story one coin takes to land; every stack fills at this pace. */
const COIN_PACE = 0.036;

/**
 * An award's ceiling as a stack of coins, one for every thousand dollars,
 * so the three awards can be compared at a glance. The coins land one at a
 * time from the bottom up; at rest the stack is whole. Coins are the mark
 * colour, not marigold or violet, which mean the drug and the anesthetic.
 */
export function AwardCoins({ coins, className }: { coins: number; className?: string }) {
  const height = 112;
  const base = height - 10 - COIN.thick;
  return (
    <svg
      viewBox={`0 0 60 ${height}`}
      className={cn('eb-pic block', className)}
      style={rest(0.94)}
      aria-hidden
    >
      <Shadow x={30} y={height - 5} w={54} />
      {Array.from({ length: coins }, (_, i) => {
        const y = base - i * COIN.step;
        const from = 0.06 + i * COIN_PACE;
        return (
          <g
            key={i}
            style={css({
              opacity: ramp(from, from + 0.02),
              transform: `translateY(calc((1 - ${ease(from, from + 0.07)}) * -16px))`,
            })}
          >
            <path
              d={`M${30 - COIN.rx} ${f(y)}v${COIN.thick}a${COIN.rx} ${COIN.ry} 0 0 0 ${2 * COIN.rx} 0v${-COIN.thick}`}
              fill={SLATE}
              stroke={EDGE}
              strokeWidth={1.4}
              strokeLinejoin="round"
            />
            <ellipse
              cx={30}
              cy={y}
              rx={COIN.rx}
              ry={COIN.ry}
              fill={WHITE}
              stroke={EDGE}
              strokeWidth={1.4}
            />
          </g>
        );
      })}
    </svg>
  );
}

/* Items -------------------------------------------------------------------- */

/* 1. The rodent replication: the hero's two jars on one line of vapor from
   one tank, so both mice get the same anesthetic at the same time, and one
   stopwatch for both. The plain mouse goes under and its moment is marked in
   violet; the hand runs on, in marigold, until the dosed mouse goes under
   too. */
function RodentReplication() {
  const dial = { cx: 251, cy: 64, r: 22 };
  const run = `calc(${ramp(0.16, 0.74)} * 290deg - ${ease(0.93, 0.99)} * 290deg)`;
  const [vx0, vy0] = polar(dial.cx, dial.cy, dial.r - 10, 110);
  const [vx1, vy1] = polar(dial.cx, dial.cy, dial.r - 3.6, 110);
  const [gx0, gy0] = polar(dial.cx, dial.cy, dial.r - 10, 270);
  const [gx1, gy1] = polar(dial.cx, dial.cy, dial.r - 3.6, 270);
  const pipe = 'M30 54V15H186V22';
  const branch = 'M96 15V22';
  return (
    <Frame at={0.57}>
      {/* The tank, and the line the anesthetic takes to both jars. */}
      <Shadow x={30} y={108} w={40} />
      <path
        d={`${pipe}${branch}`}
        fill="none"
        stroke={EDGE}
        strokeWidth={6.4}
        strokeLinejoin="round"
      />
      <path
        d={`${pipe}${branch}`}
        fill="none"
        stroke={WHITE}
        strokeWidth={2.4}
        strokeLinejoin="round"
      />
      <path
        d={pipe}
        pathLength={1}
        fill="none"
        stroke={VIOLET}
        strokeWidth={2.4}
        strokeLinejoin="round"
        style={css({ ...drawn(ramp(0.04, 0.15)), opacity: during(0.04, 0.86, 0.04) })}
      />
      <path
        d={branch}
        pathLength={1}
        fill="none"
        stroke={VIOLET}
        strokeWidth={2.4}
        style={css({ ...drawn(ramp(0.09, 0.12)), opacity: during(0.09, 0.86, 0.04) })}
      />
      <rect x={25} y={50} width={10} height={11} rx={2.4} fill={LILAC} {...OUT} />
      <rect
        x={16}
        y={59}
        width={28}
        height={46}
        rx={8}
        fill="color-mix(in srgb, var(--eb-accent) 44%, var(--eb-sheet))"
        {...OUT}
      />
      <path
        d="M22 68V94"
        fill="none"
        stroke="#fff"
        strokeWidth={2.4}
        strokeLinecap="round"
        strokeOpacity={0.7}
      />

      <Jar x={96} y={100} w={66} h={72} vapor={[0.13, 0.86]}>
        <Mouse x={0} y={-1} size={1.32} coat="plain" asleep={[0.38, 0.9]} />
      </Jar>
      <Jar x={186} y={100} w={66} h={72} given vapor={[0.13, 0.86]}>
        <Mouse x={0} y={-1} size={1.32} coat="given" asleep={[0.7, 0.9]} />
      </Jar>

      {/* One stopwatch for both. */}
      <Dial {...dial}>
        <Sweep
          {...dial}
          from={110}
          to={270}
          colour={GOLD}
          share={ramp(0.38, 0.7)}
          show={during(0.38, 0.9, 0.03)}
        />
        <path
          d={`M${f(vx0)} ${f(vy0)}L${f(vx1)} ${f(vy1)}`}
          fill="none"
          stroke={VIOLET}
          strokeWidth={3.6}
          strokeLinecap="round"
          style={css({ opacity: during(0.37, 0.9, 0.02) })}
        />
        <path
          d={`M${f(gx0)} ${f(gy0)}L${f(gx1)} ${f(gy1)}`}
          fill="none"
          stroke={EDGE}
          strokeWidth={2.6}
          strokeLinecap="round"
          style={css({ opacity: during(0.69, 0.9, 0.02) })}
        />
        <Hand {...dial} turn={run} />
      </Dial>
    </Frame>
  );
}

/* 2. The replication in swimming cells: a microscope, and in its field two
   cells swimming laps. The anesthetic comes over the field; the plain cell
   slows to a crawl and the one given epothilone B keeps its pace. Each
   leaves the track a tracker would draw. */
function CellReplication() {
  const field = { cx: 196, cy: 62 };
  const before = ramp(0.05, 0.16);
  const slow = ramp(0.16, 0.86);
  const quick = ramp(0.16, 0.8);
  const show = during(0.02, 0.92, 0.03);
  const origin = `${field.cx}px ${field.cy}px`;
  return (
    <Frame at={0.64}>
      {/* The microscope. */}
      <Shadow x={56} y={110} w={84} />
      <path d="M52 30H68C80 30 87 38 87 50V100H74V52C74 46 71 43 66 43H52Z" fill={WHITE} {...OUT} />
      <rect x={22} y={98} width={70} height={9} rx={4.5} fill={LILAC} {...OUT} />
      <rect x={36} y={23} width={18} height={40} rx={4} fill={WHITE} {...OUT} />
      <rect x={39.5} y={12} width={11} height={12} rx={2.6} fill={LILAC} {...OUT} />
      <rect x={40.5} y={62} width={9} height={9} rx={1.6} fill={SLATE} {...OUT} />
      <rect x={24} y={80} width={46} height={6.5} rx={2.4} fill={WHITE} {...OUT} />
      <rect
        x={34}
        y={75.5}
        width={22}
        height={4.5}
        rx={1.4}
        fill={WATER}
        {...OUT}
        strokeWidth={1.6}
      />
      {/* What it shows. */}
      <path d="M58 76L150 34M58 79L152 92" {...FINE} strokeDasharray="1.5 5" />
      <circle cx={field.cx} cy={field.cy} r={52} fill={WATER} {...OUT} />
      <path d="M176 30q3 -2.4 6 0t6 0M212 60q3 -2.4 6 0t6 0M168 92q3 -2.4 6 0t6 0" {...FINE} />
      <circle
        cx={field.cx}
        cy={field.cy}
        r={50.9}
        fill={VIOLET}
        style={css({ opacity: `calc(${during(0.14, 0.88, 0.06)} * 0.28)` })}
      />
      {/* The plain cell: a few strokes, then barely any. */}
      <path
        d={arc(field.cx, field.cy, 13, 196, 260)}
        pathLength={1}
        fill="none"
        stroke={DUSK}
        strokeOpacity={0.5}
        strokeWidth={2.4}
        strokeLinecap="round"
        style={css({ ...drawn(`(${before} * 0.56 + ${slow} * 0.44)`), opacity: show })}
      />
      <g style={css({ opacity: show })}>
        <g
          style={css({
            transformOrigin: origin,
            transform: `rotate(calc(196deg + ${before} * 36deg + ${slow} * 28deg))`,
          })}
        >
          <g transform={`translate(${field.cx} ${field.cy - 13}) scale(1.15)`}>
            <g className="eb-pic-bob">
              <Cell coat="plain" />
            </g>
          </g>
        </g>
      </g>
      {/* The one given epothilone B: most of a lap. */}
      <path
        d={arc(field.cx, field.cy, 38, 118, 384)}
        pathLength={1}
        fill="none"
        stroke={GOLD}
        strokeWidth={2.8}
        strokeLinecap="round"
        style={css({ ...drawn(`(${before} * 0.08 + ${quick} * 0.92)`), opacity: show })}
      />
      <g style={css({ opacity: show })}>
        <g
          style={css({
            transformOrigin: origin,
            transform: `rotate(calc(118deg + ${before} * 21deg + ${quick} * 245deg))`,
          })}
        >
          <g transform={`translate(${field.cx} ${field.cy - 38}) scale(1.3)`}>
            <g className="eb-pic-bob">
              <Cell coat="given" />
            </g>
          </g>
        </g>
      </g>
    </Frame>
  );
}

/* 3. The one addition: a look inside. A magnifying glass comes over to the
   mouse that had the drug, and in it a microtubule, the tube epothilone B
   binds, takes its marigold bands one after another. */
function BrainAssay() {
  const lens = { cx: 170, cy: 55, r: 42 };
  const tube = { x: lens.cx - 28, y: lens.cy - 12.5, w: 56, h: 25 };
  const out = `calc(1 - ${ramp(0.9, 0.95)})`;
  const band = (i: number) => `min(${ramp(0.36 + i * 0.1, 0.4 + i * 0.1)}, ${out})`;
  return (
    <Frame at={0.72}>
      <Shadow x={64} y={109} w={80} />
      <Mouse x={64} y={106} size={2.15} coat="given" />
      {/* Where it looks. */}
      <g style={css({ opacity: during(0.24, 0.9, 0.04) })}>
        <path d="M70 31L132 32M70 35L131 76" {...FINE} strokeDasharray="1.5 5" />
        <circle cx={67} cy={33} r={3.4} fill={GOLD} {...OUT} strokeWidth={1.6} />
      </g>
      {/* The glass, and what it shows. */}
      <g
        style={css({
          transform: `translateX(calc((1 - ${ease(0.06, 0.24)}) * 64px))`,
          opacity: `min(${ramp(0.06, 0.13)}, ${out})`,
        })}
      >
        <Shadow x={lens.cx + 8} y={110} w={78} />
        <path
          d="M200 85L223 107"
          fill="none"
          stroke={EDGE}
          strokeWidth={11}
          strokeLinecap="round"
        />
        <path
          d="M203 88L222 106"
          fill="none"
          stroke={SLATE}
          strokeWidth={5.4}
          strokeLinecap="round"
        />
        <circle {...lens} fill="rgb(255 255 255 / 0.78)" stroke={EDGE} strokeWidth={4.4} />
        <path
          d={arc(lens.cx, lens.cy, lens.r - 6.5, -64, -20)}
          fill="none"
          stroke="#fff"
          strokeWidth={3.2}
          strokeLinecap="round"
        />
        {/* A microtubule: a hollow tube, its near end open. */}
        <rect
          x={tube.x}
          y={tube.y}
          width={tube.w}
          height={tube.h}
          rx={12.5}
          fill={LILAC}
          {...OUT}
        />
        {[0, 1, 2].map((i) => (
          <rect
            key={i}
            x={tube.x + 15 + i * 12.4}
            y={tube.y + 1.1}
            width={7.6}
            height={tube.h - 2.2}
            fill={GOLD}
            style={css({ opacity: band(i) })}
          />
        ))}
        <rect x={tube.x} y={tube.y} width={tube.w} height={tube.h} rx={12.5} fill="none" {...OUT} />
        <ellipse cx={tube.x + 5.6} cy={lens.cy} rx={5.2} ry={11.2} fill={WHITE} {...OUT} />
        <ellipse cx={tube.x + 5.6} cy={lens.cy} rx={2.1} ry={6.4} fill={SLATE} />
      </g>
    </Frame>
  );
}

/** The picture for award `n` of the list. */
export function ItemPicture({ n }: { n: number }) {
  switch (n) {
    case 1:
      return <RodentReplication />;
    case 2:
      return <CellReplication />;
    default:
      return <BrainAssay />;
  }
}

/* Ideas -------------------------------------------------------------------- */

const WATCH = { cx: 98, cy: 44, r: 22 };

/* Rats went under later: a rat that has had the drug, under its jar, and a
   stopwatch. The hand passes the mark where it went under before, and runs
   on in marigold before the rat sleeps. */
function Rats() {
  const run = `calc(${ramp(0.1, 0.72)} * 285deg - ${ease(0.93, 0.99)} * 285deg)`;
  return (
    <>
      <Jar x={35} y={66} w={50} h={58} given vapor={[0.07, 0.88]}>
        <Mouse x={0} y={-1} coat="given" rat asleep={[0.72, 0.9]} />
      </Jar>
      <Dial {...WATCH} mark={150}>
        <Sweep
          {...WATCH}
          from={0}
          to={150}
          colour={VIOLET}
          share={ramp(0.1, 0.426)}
          show={during(0.1, 0.9, 0.03)}
        />
        <Sweep
          {...WATCH}
          from={150}
          to={285}
          colour={GOLD}
          share={ramp(0.426, 0.72)}
          show={during(0.42, 0.9, 0.03)}
        />
        <Hand {...WATCH} turn={run} />
      </Dial>
    </>
  );
}

/* Mice did too: two mice under the same vapor, each with a bar that fills
   while it stays awake. Both pass the mark; the one given the drug goes
   much further. */
function Mice() {
  return (
    <>
      <Jar x={33} y={59} w={46} h={51} vapor={[0.06, 0.88]}>
        <Mouse x={0} y={-1} size={0.9} coat="plain" asleep={[0.44, 0.9]} />
      </Jar>
      <Jar x={95} y={59} w={46} h={51} given vapor={[0.06, 0.88]}>
        <Mouse x={0} y={-1} size={0.9} coat="given" asleep={[0.7, 0.9]} />
      </Jar>
      <Bar x={11} y={73.5} w={44} colour={VIOLET} to={0.56} fill={[0.1, 0.44]} mark={0.4} />
      <Bar x={73} y={73.5} w={44} colour={GOLD} to={0.98} fill={[0.1, 0.7]} mark={0.4} />
    </>
  );
}

/* Swimming cells slowed less: two lanes. The anesthetic comes over both;
   the plain cell slows to a crawl, and the one given the drug swims on to
   the end. */
function Cells() {
  const before = ramp(0.04, 0.16);
  const show = during(0.01, 0.92, 0.03);
  const lane = (y: number) => (
    <>
      <rect x={5} y={y - 11.5} width={118} height={23} rx={11.5} fill={WATER} {...OUT} />
      <path
        d={`M40 ${y - 4}q3 -2.4 6 0t6 0M74 ${y + 5}q3 -2.4 6 0t6 0M98 ${y - 3.5}q3 -2.4 6 0t6 0`}
        {...FINE}
      />
      <rect
        x={6.1}
        y={y - 10.4}
        width={115.8}
        height={20.8}
        rx={10.4}
        fill={VIOLET}
        style={css({ opacity: `calc(${during(0.13, 0.88, 0.06)} * 0.3)` })}
      />
    </>
  );
  return (
    <>
      {lane(24)}
      {lane(57)}
      <g style={css({ opacity: show })}>
        <g
          style={css({
            transform: `translateX(calc(${before} * 14px + ${ramp(0.16, 0.86)} * 12px))`,
          })}
        >
          <g transform="translate(22 24)">
            <Wake colour={DUSK} show={`calc(${during(0.05, 0.15, 0.03)} * 0.6)`} />
            <g className="eb-pic-bob">
              <Cell coat="plain" />
            </g>
          </g>
        </g>
      </g>
      <g style={css({ opacity: show })}>
        <g
          style={css({
            transform: `translateX(calc(${before} * 14px + ${ramp(0.16, 0.62)} * 72px))`,
          })}
        >
          <g transform="translate(22 57)">
            <Wake colour={GOLD} show={during(0.05, 0.6, 0.03)} />
            <g className="eb-pic-bob">
              <Cell coat="given" />
            </g>
          </g>
        </g>
      </g>
    </>
  );
}

/* Epothilone D did the opposite: a mouse given the sister drug, under the
   same jar and the same stopwatch as the first. The hand stops well short of
   the mark: it went under sooner. A thin line then runs back from the mark
   to the hand, the stretch it fell short by, and the way epothilone B ran
   on past the mark is left faint. */
function Sister() {
  const run = `calc(${ramp(0.12, 0.38)} * 84deg - ${ease(0.93, 0.99)} * 84deg)`;
  const { cx, cy, r } = WATCH;
  // The stretch it fell short by, drawn back from the mark toward the hand.
  const [fx, fy] = polar(cx, cy, r - 6.5, 146);
  const [hx, hy] = polar(cx, cy, r - 6.5, 92);
  const back = `M${f(fx)} ${f(fy)}A${r - 6.5} ${r - 6.5} 0 0 0 ${f(hx)} ${f(hy)}`;
  return (
    <>
      <Jar x={35} y={66} w={50} h={58} vapor={[0.07, 0.88]}>
        <Mouse x={0} y={-1} coat="sister" asleep={[0.38, 0.9]} />
      </Jar>
      <Dial {...WATCH} mark={150}>
        <path
          d={arc(cx, cy, r - 6.5, 150, 285)}
          fill="none"
          stroke={GOLD}
          strokeOpacity={0.5}
          strokeWidth={3}
          strokeDasharray="0.1 5.2"
          strokeLinecap="round"
        />
        <Sweep
          {...WATCH}
          from={0}
          to={84}
          colour={VIOLET}
          share={ramp(0.12, 0.38)}
          show={during(0.12, 0.9, 0.03)}
        />
        <path
          d={back}
          pathLength={1}
          fill="none"
          stroke={DUSK}
          strokeWidth={2.6}
          style={css({ ...drawn(ease(0.42, 0.58)), opacity: during(0.42, 0.9, 0.03) })}
        />
        <Hand {...WATCH} turn={run} />
      </Dial>
    </>
  );
}

/**
 * The icon for one finding in the row, by its id: wider than it is tall, so
 * a jar and a stopwatch sit side by side.
 */
export function IdeaIcon({ id }: { id: string }) {
  let picture: ReactNode;
  let at = 0.6;
  switch (id) {
    case 'rats':
      picture = <Rats />;
      at = 0.62;
      break;
    case 'mice':
      picture = <Mice />;
      at = 0.6;
      break;
    case 'cells':
      picture = <Cells />;
      at = 0.64;
      break;
    default:
      picture = <Sister />;
      at = 0.62;
  }
  return (
    <svg
      viewBox="0 0 128 80"
      aria-hidden
      className="eb-pic h-[90px] w-[144px] shrink-0"
      style={rest(at)}
    >
      {picture}
    </svg>
  );
}

/* The timeline ------------------------------------------------------------- */

/**
 * The picture for step `step` (0 to 3) of the timeline: a proposal sent,
 * weighed, decided, and the gift paid to an institution. The mark colour is
 * on the one part of each that moves.
 */
export function TimelineIcon({ step, className }: { step: number; className?: string }) {
  const pictures = [
    // Sent: a sheet with its lines, lifting off, and an arrow up and out.
    <g key="sent">
      <Shadow x={26} y={58} w={36} />
      <g style={css({ transform: `translateY(calc(${during(0.12, 0.86, 0.14)} * -4px))` })}>
        <rect x={10} y={12} width={32} height={41} rx={4} fill={WHITE} {...OUT} />
        <path d="M17 23H35M17 30H35M17 37H28" {...FINE} />
      </g>
      <g
        style={css({
          transform: `translateY(calc((1 - ${ease(0.14, 0.4)}) * 12px))`,
          opacity: during(0.14, 0.86, 0.08),
        })}
      >
        <path
          d="M53 42V15M45.5 22.5L53 15L60.5 22.5"
          fill="none"
          stroke={MARK}
          strokeWidth={3.4}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    </g>,
    // Weighed: a balance; the proposal lands in one pan and the beam tips to it.
    <g key="weighed">
      <Shadow x={32} y={58} w={34} />
      <path d="M32 14V52M21 53H43" fill="none" {...OUT} strokeWidth={2.8} />
      <g
        style={css({
          transformOrigin: '32px 19px',
          transform: `rotate(calc(${ease(0.3, 0.46)} * 9deg - ${ease(0.9, 0.98)} * 9deg))`,
        })}
      >
        <path d="M11 19H53" fill="none" {...OUT} strokeWidth={2.8} />
        <path d="M11 19L5.5 34H16.5Z" fill={WHITE} {...OUT} strokeWidth={1.8} />
        <path d="M4 34Q11 43 18 34Z" fill={LILAC} {...OUT} />
        <path d="M53 19L47.5 34H58.5Z" fill={WHITE} {...OUT} strokeWidth={1.8} />
        <path d="M46 34Q53 43 60 34Z" fill={LILAC} {...OUT} />
        <g
          style={css({
            transform: `translateY(calc((1 - ${ease(0.12, 0.3)}) * -16px))`,
            opacity: during(0.12, 0.88, 0.05),
          })}
        >
          <rect
            x={47.5}
            y={24.5}
            width={11}
            height={9.5}
            rx={1.8}
            fill={MARK}
            {...OUT}
            strokeWidth={1.8}
          />
        </g>
      </g>
      <circle cx={32} cy={19} r={2.6} fill={EDGE} />
    </g>,
    // Decided: a calendar page, and the tick stamped on it.
    <g key="decided">
      <Shadow x={28} y={58} w={40} />
      <rect x={8} y={14} width={40} height={38} rx={5} fill={WHITE} {...OUT} />
      <path d="M8 25H48V19Q48 14 43 14H13Q8 14 8 19Z" fill={LILAC} {...OUT} />
      <path d="M18 9V18M38 9V18" fill="none" {...OUT} strokeWidth={2.8} />
      <path d="M15 33H22M28 33H35M15 41H22" {...FINE} />
      <g
        className="eb-pic-centre"
        style={css({
          transform: `scale(calc(0.4 + ${ease(0.16, 0.3)} * 0.6))`,
          opacity: during(0.16, 0.88, 0.05),
        })}
      >
        <circle cx={47} cy={45} r={11} fill={MARK} {...OUT} />
        <path
          d="M41.6 45L45.6 49L52.6 41"
          fill="none"
          stroke="#fff"
          strokeWidth={3}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    </g>,
    // Paid: an institution, and the gift dropping in behind its roof.
    <g key="paid">
      <Shadow x={32} y={59} w={50} />
      <g
        style={css({
          transform: `translateY(calc((1 - ${ease(0.12, 0.36)}) * -13px))`,
          opacity: during(0.1, 0.88, 0.05),
        })}
      >
        <circle cx={32} cy={17} r={8} fill={MARI} {...OUT} />
        <path d="M32 13V21" fill="none" stroke={EDGE} strokeWidth={2} strokeLinecap="round" />
      </g>
      <path d="M12 34H52V49H12Z" fill={LILAC} stroke="none" />
      <path d="M17 34V49M27 34V49M37 34V49M47 34V49" fill="none" {...OUT} strokeWidth={3.4} />
      <rect x={8} y={48} width={48} height={6.5} rx={2} fill={WHITE} {...OUT} />
      <path d="M7 34L32 19L57 34Z" fill={WHITE} {...OUT} />
    </g>,
  ];
  return (
    <svg
      viewBox="0 0 64 64"
      aria-hidden
      className={cn('eb-pic block', className)}
      style={rest(0.6)}
    >
      {pictures[step] ?? pictures[pictures.length - 1]}
    </svg>
  );
}
