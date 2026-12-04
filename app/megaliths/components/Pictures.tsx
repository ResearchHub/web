import type { CSSProperties, ReactNode } from 'react';
import { cn } from '@/utils/styles';

/**
 * The page's small pictures: one for each idea in the row (`IdeaIcon`), one
 * for each item in the list (`ItemPicture`) and one for each step of the
 * timeline (`TimelineIcon`). Every item gets its own; none is shared, and
 * none is a stock icon.
 *
 * They share one hand, the hero's: a two-ink risograph print. The line is
 * the purple ink; fills are dot screens of the orange ink or the purple at
 * a few strengths, solid where an ink prints full; every edge wanders a
 * little and the paper shows through in specks (`mg-riso` in
 * `PictureDefs`). Each is one idea, large in its frame, drawn in
 * the state that tells it (the bone mended, the flower standing); where
 * motion is welcome its loop starts from how things were before and comes
 * to that (`mg-pic-*` in megaliths.css). The accent is on the part the
 * item is about. They are pictures of the idea, not of any result, and they
 * carry no words: the text beside each says what it is, so they are hidden
 * from assistive technology.
 *
 * The page's few props carry from one picture to the next: a dressed block
 * of sandstone, a polygonal block of grey andesite, a timber form, a lens.
 * The accent (solid purple) is only ever on the evidence that decides: the hidden
 * face, the matched layer, the aligned needle, the sealed sample.
 */

/* The hand ------------------------------------------------------------------ */

/* The line is the purple ink and the paper the sheet's (as in "How to
   apply"), so a picture is a print on paper whatever the page's ground. */
const EDGE = 'var(--mg-accent)';
export const OUT = {
  fill: 'none',
  stroke: EDGE,
  strokeWidth: 2.4,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;
/** A lighter line, for a crease, a strand or a seam inside a shape. */
export const FINE = { ...OUT, strokeWidth: 1.5, strokeOpacity: 0.45 } as const;

/** Paper, the orange ink in a light and a heavy screen and at full, and the purple at full (the accent). */
export const PAPER = 'var(--mg-sheet)';
export const TINT = 'url(#mg-ht-orange-lo)';
export const TONE = 'url(#mg-ht-orange-hi)';
export const SECOND = 'var(--mg-ink-2)';
export const LIT = 'var(--mg-accent)';
/** The purple in a light and a heavy screen, for stone, and for what is spent, switched off or only context. */
export const GREY = 'url(#mg-ht-purple-lo)';
export const SLATE = 'url(#mg-ht-purple-hi)';
/** The shaded side of a shape: a sparse purple screen laid over its fill. */
export const SHADE = 'url(#mg-ht-shade)';
/** The timeline's moving parts print in the orange ink. */
const MARK = SECOND;
/** Where an object stands: a sparse screen, not a soft shadow. */
const SHADOW = 'url(#mg-ht-floor)';
/** The print's roughness, applied to each picture as a whole. */
const ROUGH = 'url(#mg-riso)';

/** A part's turn in its picture's sequence, and how far a sliding part travels. */
export const turn = (i: number) => ({ '--i': i }) as CSSProperties;
export const travel = (dx: number, dy = 0) =>
  ({ '--dx': `${dx}px`, '--dy': `${dy}px` }) as CSSProperties;

/**
 * A part that acts: its loop starts from how it was before (`from`, a CSS
 * transform) and comes to where it is drawn. `at` is the point it turns
 * about, in the drawing's units.
 */
export const act = (from: string, at?: [number, number]) => ({
  className: 'mg-pic-act',
  style: {
    '--from': from,
    ...(at ? { transformOrigin: `${at[0]}px ${at[1]}px` } : {}),
  } as CSSProperties,
});
/** Shown only before the change (never in the still), and only after it. */
export const BEFORE = { className: 'mg-pic-before', opacity: 0 } as const;
export const AFTER = { className: 'mg-pic-after' } as const;
/** A part that shakes by `amp` degrees each way about `at`, then holds still. */
export const shake = (amp: number, at: [number, number]) => ({
  className: 'mg-pic-tremble',
  style: { '--amp': `${amp}deg`, transformOrigin: `${at[0]}px ${at[1]}px` } as CSSProperties,
});

/** An item's picture: wide, to sit beside a few lines of text. */
function Frame({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 280 124" className="block h-auto w-full" aria-hidden>
      <g filter={ROUGH}>{children}</g>
    </svg>
  );
}

/**
 * A dot screen of one ink. With `paper` it prints on the sheet and hides
 * what is behind it, as a flat fill would; without, it lays over.
 */
const Screen = ({
  id,
  ink,
  r,
  size = 3.4,
  angle,
  paper = true,
}: {
  id: string;
  ink: string;
  r: number;
  size?: number;
  angle: number;
  paper?: boolean;
}) => (
  <pattern
    id={id}
    width={size}
    height={size}
    patternUnits="userSpaceOnUse"
    patternTransform={`rotate(${angle})`}
  >
    {paper && <rect width={size} height={size} fill="var(--mg-sheet)" />}
    <circle cx={size / 2} cy={size / 2} r={r} fill={ink} />
  </pattern>
);

/**
 * What the pictures share: the inks' dot screens, the print's roughness,
 * the glow, and the shapes a few of them are cut to. `page.tsx` mounts it
 * once, above every section; each picture refers to them by id.
 */
export function PictureDefs() {
  return (
    <svg aria-hidden width={0} height={0} className="absolute">
      <defs>
        {/* Each ink keeps its own screen angle, as in the hero. */}
        <Screen id="mg-ht-orange-lo" ink="var(--mg-ink-2)" r={0.85} angle={75} />
        <Screen id="mg-ht-orange-hi" ink="var(--mg-ink-2)" r={1.35} angle={75} />
        <Screen id="mg-ht-purple-lo" ink="var(--mg-accent)" r={0.7} angle={15} />
        <Screen id="mg-ht-purple-hi" ink="var(--mg-accent)" r={1.25} angle={15} />
        <Screen id="mg-ht-shade" ink="var(--mg-accent)" r={0.8} angle={15} paper={false} />
        <Screen
          id="mg-ht-floor"
          ink="var(--mg-accent)"
          r={0.6}
          size={2.6}
          angle={15}
          paper={false}
        />
        {/* The print: edges wander a little, and the paper shows through in specks. */}
        <filter id="mg-riso" filterUnits="userSpaceOnUse" x={-60} y={-60} width={420} height={260}>
          <feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves={2} seed={3} />
          <feDisplacementMap
            in="SourceGraphic"
            scale={1.6}
            xChannelSelector="R"
            yChannelSelector="G"
            result="moved"
          />
          <feTurbulence type="fractalNoise" baseFrequency="1.4" numOctaves={1} seed={8} />
          <feColorMatrix
            type="matrix"
            values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -6 0 0 0 4.4"
            result="holes"
          />
          <feComposite in="moved" in2="holes" operator="in" />
        </filter>
        <radialGradient id="mg-glow">
          <stop offset="0" stopColor="var(--mg-ink-2)" stopOpacity="0.5" />
          <stop offset="1" stopColor="var(--mg-ink-2)" stopOpacity="0" />
        </radialGradient>
        {/* The microscope's view in item 9: what it shows is cut to it. */}
        <clipPath id="mg-section-view">
          <circle cx={196} cy={60} r={44} />
        </clipPath>
      </defs>
    </svg>
  );
}

const Glow = ({ x, y, r }: { x: number; y: number; r: number }) => (
  <circle cx={x} cy={y} r={r} fill="url(#mg-glow)" />
);

/** The soft shadow a picture's object stands on: in the list, and in the row. */
const Floor = ({ x, w, y = 108 }: { x: number; w: number; y?: number }) => (
  <ellipse cx={x} cy={y} rx={w / 2} ry={4} fill={SHADOW} />
);
const RowFloor = ({ x, w, y = 75.6 }: { x: number; w: number; y?: number }) => (
  <ellipse cx={x} cy={y} rx={w / 2} ry={2.6} fill={SHADOW} />
);

/** A thick line with the outline round it: a stem, a handle, a post. */
const Limb = ({ d, fill, w = 5 }: { d: string; fill: string; w?: number }) => (
  <>
    <path d={d} {...OUT} strokeWidth={w + 4.4} />
    <path d={d} {...OUT} stroke={fill} strokeWidth={w} />
  </>
);

/* The kit ------------------------------------------------------------------- */

/**
 * A dressed block seen from a little above and to the left: its face, its
 * top and its shaded side. `d` is how deep it looks.
 */
function Ashlar({
  x,
  y,
  w,
  h,
  d = 14,
  fill = TONE,
  top = TINT,
  line = 2.4,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  d?: number;
  fill?: string;
  top?: string;
  line?: number;
}) {
  const dy = d * 0.62;
  const side = `M${x + w} ${y}L${x + w + d} ${y - dy}V${y + h - dy}L${x + w} ${y + h}Z`;
  return (
    <g>
      <path d={`M${x} ${y}L${x + d} ${y - dy}H${x + w + d}L${x + w} ${y}Z`} fill={top} />
      <path d={side} fill={fill} />
      <path d={side} fill={SHADE} />
      <path d={side} fill={SHADE} />
      <rect x={x} y={y} width={w} height={h} fill={fill} />
      <path
        d={`M${x} ${y}L${x + d} ${y - dy}H${x + w + d}V${y + h - dy}L${x + w} ${y + h}H${x}ZM${x} ${y}H${x + w}V${y + h}M${x + w} ${y}L${x + w + d} ${y - dy}`}
        {...OUT}
        strokeWidth={line}
      />
    </g>
  );
}

/** A polygonal block of grey andesite: flat face, softened edges, light from the upper left. */
function Stone({ d, line = 2.4 }: { d: string; line?: number }) {
  return (
    <g>
      <path d={d} fill={GREY} />
      <path d={d} fill={PAPER} fillOpacity={0.28} transform="translate(-2 -2)" />
      <path d={d} {...OUT} strokeWidth={line} />
    </g>
  );
}

/** A lens on a handle, its glass a little milky. */
function Lens({ x, y, r }: { x: number; y: number; r: number }) {
  const k = r * 0.72;
  return (
    <g>
      <Limb d={`M${x + k} ${y + k}L${x + r * 1.45} ${y + r * 1.45}`} fill={SECOND} w={5} />
      <circle cx={x} cy={y} r={r} fill={PAPER} fillOpacity={0.35} />
      <circle cx={x} cy={y} r={r} {...OUT} strokeWidth={3} />
      <path
        d={`M${x - r * 0.6} ${y - r * 0.25}A${r * 0.66} ${r * 0.66} 0 0 1 ${x - r * 0.2} ${y - r * 0.62}`}
        {...OUT}
        stroke={PAPER}
        strokeWidth={2.4}
      />
    </g>
  );
}

/* Items -------------------------------------------------------------------- */

/* A list picture is one idea, acted out, large in its frame. Each is drawn
   as it ends up; its loop starts from how things were before. */

/* 1. Samples beyond doubt: a chip from a known block goes into a bag, which
   is sealed, and its tag is ticked: a sample whose origin is not in doubt. */
function ItemSamples() {
  return (
    <Frame>
      <Floor x={140} w={232} />
      <Ashlar x={20} y={50} w={62} h={56} d={16} fill={GREY} top={PAPER} />
      {/* Where the chip came from. */}
      <path {...AFTER} d="M68 50L82 50L82 64L72 60Z" fill={SLATE} />
      <g {...act('translate(-82px, -24px) rotate(-24deg)', [156, 80])}>
        <path d="M140 74L155 66L170 71L172 87L157 95L142 88Z" fill={GREY} />
        <path d="M157 95L172 87L170 71L163 82Z" fill={SHADE} />
        <path d="M140 74L155 66L170 71L172 87L157 95L142 88Z" {...OUT} />
      </g>
      {/* The bag, clear, over the chip. */}
      <rect x={116} y={30} width={80} height={76} rx={9} fill={PAPER} fillOpacity={0.45} />
      <rect x={116} y={30} width={80} height={76} rx={9} {...OUT} />
      <rect x={116} y={30} width={80} height={12} rx={4} {...OUT} fill={TINT} />
      <rect {...AFTER} x={116} y={30} width={80} height={12} rx={4} fill={LIT} />
      <path d="M194 38Q206 40 214 58" {...FINE} strokeOpacity={0.7} />
      <g transform="rotate(10 232 70)">
        <rect x={208} y={52} width={50} height={36} rx={5} {...OUT} fill={PAPER} />
        <circle cx={216} cy={60} r={3} {...OUT} strokeWidth={1.8} />
        <path d="M226 62H250M216 72H232" {...FINE} />
        <path {...AFTER} d="M232 76L238 82L252 68" {...OUT} stroke={LIT} strokeWidth={3.4} />
      </g>
    </Frame>
  );
}

/* 2. Written or rebuilt: a lens travels back from a modern book, past an old
   codex, to the oldest source, a papyrus, which lights up. */
function ItemTrace() {
  return (
    <Frame>
      <Floor x={140} w={240} />
      <g {...AFTER}>
        <g className="mg-pic-pulse">
          <Glow x={52} y={62} r={40} />
        </g>
      </g>
      {/* The oldest: a papyrus between its rolls. */}
      <rect x={28} y={30} width={50} height={70} fill={TINT} />
      <path d="M28 30H78M28 100H78" {...OUT} />
      <path d="M36 44H70M36 54H66M36 64H70M36 74H60M36 84H68" {...FINE} />
      <path
        {...AFTER}
        d="M36 44H70M36 54H66M36 64H70M36 74H60M36 84H68"
        {...OUT}
        stroke={LIT}
        strokeWidth={2.4}
      />
      <rect x={18} y={24} width={12} height={82} rx={6} {...OUT} fill={TONE} />
      <rect x={76} y={24} width={12} height={82} rx={6} {...OUT} fill={TONE} />
      {/* An old codex, leather bound. */}
      <rect x={108} y={34} width={50} height={72} rx={4} {...OUT} fill={SECOND} />
      <path d="M116 34V106" {...OUT} strokeWidth={2} />
      <path d="M124 52H150M124 60H146" {...FINE} stroke={PAPER} strokeOpacity={0.8} />
      <rect x={152} y={64} width={10} height={12} rx={2} {...OUT} strokeWidth={2} fill={TONE} />
      {/* A modern book. */}
      <rect x={190} y={46} width={62} height={60} rx={3} {...OUT} fill={PAPER} />
      <rect x={190} y={46} width={62} height={16} rx={3} {...OUT} fill={TONE} />
      <path d="M200 74H242M200 84H236" {...FINE} />
      <g {...act('translate(160px, 6px)')}>
        <Lens x={52} y={58} r={24} />
      </g>
    </Frame>
  );
}

/* 3. The first witnesses: an early chronicle lies open; on one page a drawing
   of fitted stones draws itself, and on the other a word is marked. */
function ItemChronicle() {
  const stones = [
    'M78 50L102 47L105 64L80 67Z',
    'M107 46L131 49L129 65L109 66Z',
    'M80 71L100 69L103 90L79 91Z',
    'M106 70L130 69L132 90L107 91Z',
  ];
  return (
    <Frame>
      <Floor x={140} w={176} />
      <path
        d="M60 32V106Q104 100 140 110Q176 100 220 106V32Q176 26 140 36Q104 26 60 32Z"
        {...OUT}
        fill={SECOND}
      />
      <path d="M140 36Q108 26 68 32V100Q108 94 140 104Z" {...OUT} fill={PAPER} />
      <path d="M140 36Q172 26 212 32V100Q172 94 140 104Z" {...OUT} fill={PAPER} />
      <path d="M140 36V104" fill="none" stroke={SHADE} strokeWidth={8} />
      {stones.map((d) => (
        <path key={d} d={d} fill={GREY} />
      ))}
      {stones.map((d, i) => (
        <path
          key={`l${d}`}
          d={d}
          {...OUT}
          strokeWidth={2}
          pathLength={1}
          className="mg-pic-draw"
          style={turn(i)}
        />
      ))}
      <path d="M152 46H200M152 56H196M152 66H200M152 76H188M152 86H198" {...FINE} />
      <path {...AFTER} d="M158 66H186" {...OUT} stroke={LIT} strokeWidth={4} />
    </Frame>
  );
}

/* 4. Merer's logbook: a papyrus with a boat carrying a block, and the tally
   of trips counted in, stroke by stroke. */
function ItemLogbook() {
  const ticks = [128, 138, 148, 158, 184, 194, 204, 214, 232];
  return (
    <Frame>
      <Floor x={140} w={232} />
      <path d="M26 20Q80 14 140 20T254 18L256 102Q200 108 140 102T24 106Z" {...OUT} fill={TINT} />
      <path d="M34 34H112M34 94H246" {...FINE} strokeOpacity={0.25} />
      {/* The boat and its block, drawn in ink. */}
      <path d="M36 70Q72 88 110 70" {...OUT} fill={PAPER} />
      <path d="M36 70Q72 80 110 70" {...FINE} />
      <rect x={60} y={52} width={26} height={18} rx={1.5} {...OUT} fill={TONE} />
      <path d="M46 70V36M46 38L58 50" {...OUT} strokeWidth={2} />
      <path d="M32 84Q44 80 56 84T80 84T104 84" {...FINE} />
      {/* The tally: trips, one stroke at a time. */}
      {ticks.map((x, i) => (
        <path
          key={x}
          d={`M${x} 40V80`}
          {...OUT}
          stroke={LIT}
          strokeWidth={3.4}
          className="mg-pic-pop"
          style={{ ...turn(i), transformOrigin: `${x}px 80px` }}
        />
      ))}
      <path d="M122 72L164 46M178 72L220 46" {...OUT} stroke={LIT} strokeWidth={3} />
    </Frame>
  );
}

/* 5. The two faces of a joint: two fitted blocks part, and the faces that met
   inside the joint show the same profile, in green. */
function ItemJoint() {
  const joint = 'M140 24L146 42L136 58L148 76L138 92L142 106';
  return (
    <Frame>
      <Floor x={140} w={240} />
      <g {...act('translate(15px, 0px)')}>
        <g transform="translate(-15 0)">
          <Stone
            d={`M30 30Q80 18 140 24L146 42L136 58L148 76L138 92L142 106L40 106Q24 68 30 30Z`}
          />
          <path {...AFTER} d={joint} {...OUT} stroke={LIT} strokeWidth={4} />
          <path d="M48 58H96M58 74H108" {...FINE} />
        </g>
      </g>
      <g {...act('translate(-15px, 0px)')}>
        <g transform="translate(15 0)">
          <Stone d={`M140 24Q200 20 248 30Q258 70 244 106L142 106L138 92L148 76L136 58L146 42Z`} />
          <path {...AFTER} d={joint} {...OUT} stroke={LIT} strokeWidth={4} />
          <path d="M172 52H226M178 80H232" {...FINE} />
        </g>
      </g>
    </Frame>
  );
}

/* 6. Casting's signs on carved stone: a lamp swings over a block cut by a
   mason, chisel marks and all, and the knob at its base glows anyway. */
function ItemLamp() {
  return (
    <Frame>
      <Floor x={160} w={200} />
      <path d="M104 42Q150 34 214 42Q222 72 214 104H104Q96 72 104 42Z" {...OUT} fill={GREY} />
      <path d="M214 42Q222 72 214 104H196Q206 72 200 44Z" fill={SHADE} />
      <path
        d="M116 56L126 64M134 52L144 60M158 54L168 62M120 78L130 86M146 76L156 84M176 70L186 78"
        {...FINE}
        strokeOpacity={0.6}
      />
      {/* The knob at its foot. */}
      <path d="M128 104Q128 92 140 92Q152 92 152 104" {...OUT} fill={GREY} />
      <g {...AFTER}>
        <path d="M72 34L120 104H160L92 26Z" fill={LIT} fillOpacity={0.14} />
        <g className="mg-pic-pulse">
          <Glow x={140} y={98} r={24} />
        </g>
        <path d="M130 104Q130 94 140 94Q150 94 150 104Z" fill={LIT} />
      </g>
      <g {...act('translate(-46px, -8px) rotate(-16deg)', [80, 30])}>
        <g transform="rotate(34 80 30)">
          <rect x={58} y={20} width={44} height={20} rx={5} {...OUT} fill={SLATE} />
          <rect x={98} y={22} width={8} height={16} rx={2} {...OUT} fill={LIT} />
          <path d="M66 20Q80 4 94 20" {...OUT} strokeWidth={3} />
        </g>
      </g>
    </Frame>
  );
}

/* 7. Bedding in the Giza blocks: a block comes to rest beside the quarry it
   came from, and its layers line up with the bedrock's, in green. */
function ItemBedding() {
  const layers = [68, 80, 94];
  return (
    <Frame>
      <Floor x={140} w={240} />
      <path d="M14 106V44Q40 30 76 36L104 34V62H126V106Z" {...OUT} fill={TONE} />
      <path d="M104 62H126V106H112Z" fill={SHADE} />
      {[48, ...layers].map((y) => (
        <path key={y} d={`M${y === 48 ? 16 : 16} ${y}H${y === 48 ? 102 : 124}`} {...FINE} />
      ))}
      <path d="M40 86q4 -5 8 0q-4 3 -8 0" {...OUT} strokeWidth={1.6} fill={PAPER} />
      <g {...AFTER}>
        {layers.map((y) => (
          <path
            key={y}
            d={`M126 ${y}H158`}
            {...OUT}
            stroke={LIT}
            strokeWidth={2.6}
            strokeDasharray="4 5"
          />
        ))}
      </g>
      <g {...act('translate(18px, -18px) rotate(10deg)', [190, 84])}>
        <Ashlar x={158} y={62} w={58} h={44} d={14} />
        {layers.map((y) => (
          <path key={y} d={`M158 ${y}H216`} {...FINE} />
        ))}
        <path d="M184 86q4 -5 8 0q-4 3 -8 0" {...OUT} strokeWidth={1.6} fill={PAPER} />
        <g {...AFTER}>
          {layers.map((y) => (
            <path key={y} d={`M158 ${y}H216`} {...OUT} stroke={LIT} strokeWidth={2.6} />
          ))}
        </g>
      </g>
      <g {...AFTER}>
        {layers.map((y) => (
          <path key={y} d={`M16 ${y}H124`} {...OUT} stroke={LIT} strokeWidth={2.6} />
        ))}
      </g>
    </Frame>
  );
}

/* 8. The magnetism of the volcanic blocks: compasses laid across a block of
   andesite swing from every way to one, as a natural lava keeps them. */
function ItemMagnet() {
  const needles: [number, number, number][] = [
    [96, 52, 70],
    [140, 50, -120],
    [184, 52, 150],
    [96, 84, -50],
    [140, 84, 100],
    [184, 84, -160],
  ];
  return (
    <Frame>
      <Floor x={146} w={200} />
      <Ashlar x={62} y={30} w={156} h={76} d={18} fill={GREY} top={PAPER} />
      {needles.map(([x, y, from]) => (
        <g key={`${x}-${y}`}>
          <circle cx={x} cy={y} r={14} {...OUT} strokeWidth={2} fill={PAPER} />
          <g {...act(`rotate(${from}deg)`, [x, y])}>
            <g transform={`rotate(-30 ${x} ${y})`}>
              <path d={`M${x} ${y}L${x + 11} ${y}L${x} ${y - 3.4}Z`} fill={LIT} />
              <path d={`M${x} ${y}L${x + 11} ${y}L${x} ${y + 3.4}Z`} fill={LIT} />
              <path d={`M${x} ${y - 3.4}L${x - 11} ${y}L${x} ${y + 3.4}Z`} fill={PAPER} />
              <path
                d={`M${x - 11} ${y}L${x} ${y - 3.4}L${x + 11} ${y}L${x} ${y + 3.4}Z`}
                {...OUT}
                strokeWidth={1.6}
              />
            </g>
          </g>
          <circle cx={x} cy={y} r={1.8} fill={EDGE} />
        </g>
      ))}
    </Frame>
  );
}

/* 9. What the quarry matches can show: under a microscope, a slice of the
   stone shows its structure, the layers and a fossil shell in place. */
function ItemSection() {
  return (
    <Frame>
      <Floor x={140} w={220} />
      {/* The microscope: base, arm, stage, tube. */}
      <rect x={42} y={98} width={64} height={10} rx={4} {...OUT} fill={SLATE} />
      <path d="M92 98V70Q92 42 72 30" {...OUT} strokeWidth={9} />
      <path d="M92 98V70Q92 42 72 30" {...OUT} stroke={SLATE} strokeWidth={4.6} />
      <rect x={46} y={72} width={44} height={7} rx={2} {...OUT} fill={TONE} />
      <rect x={58} y={68} width={20} height={4} {...OUT} fill={PAPER} strokeWidth={1.6} />
      <g {...act('translate(0px, -10px)')}>
        <rect
          x={56}
          y={20}
          width={16}
          height={42}
          rx={3}
          {...OUT}
          fill={PAPER}
          transform="rotate(-14 64 41)"
        />
        <rect
          x={52}
          y={14}
          width={22}
          height={8}
          rx={2}
          {...OUT}
          fill={SLATE}
          transform="rotate(-14 64 41)"
        />
      </g>
      {/* What it shows. */}
      <path d="M112 58L150 52M112 66L150 72" {...FINE} strokeDasharray="3 4" />
      <g {...AFTER}>
        <circle cx={196} cy={60} r={44} fill={PAPER} />
        <g clipPath="url(#mg-section-view)">
          <rect x={150} y={14} width={92} height={92} fill={TINT} />
          <path
            d="M150 40Q196 34 242 42M150 56Q196 50 242 58M150 74Q196 68 242 76M150 90Q196 86 242 92"
            {...OUT}
            strokeWidth={1.8}
            stroke={SECOND}
          />
          <path
            d="M184 62a10 10 0 1 1 16 6a6 6 0 1 1 -8 -6a3 3 0 1 1 3 3"
            {...OUT}
            stroke={LIT}
            strokeWidth={3}
          />
        </g>
        <circle cx={196} cy={60} r={44} {...OUT} strokeWidth={3} />
      </g>
    </Frame>
  );
}

/* 10. The andesite's road: a dressed block crosses the lake on a reed boat
   from the mountain it was cut from. */
function ItemRoad() {
  return (
    <Frame>
      <path d="M10 76L48 30L70 50L92 22L134 76Z" {...OUT} fill={TINT} />
      <path d="M92 22L134 76H104L84 46Z" fill={SHADE} />
      <path d="M10 82H270" {...OUT} strokeWidth={2} />
      <path
        d="M20 96Q34 92 48 96T76 96M110 104Q124 100 138 104T166 104M196 96Q210 92 224 96T252 96"
        {...FINE}
      />
      <g {...act('translate(-74px, 2px)')}>
        <g className="mg-pic-drift">
          <g {...AFTER}>
            <Glow x={176} y={62} r={30} />
          </g>
          <path
            d="M120 78Q176 98 236 78Q244 72 248 62Q234 76 176 82Q132 82 112 68Q114 74 120 78Z"
            {...OUT}
            fill={TONE}
          />
          <path d="M134 82L130 74M154 86L152 78M176 88V80M198 86L200 78M218 82L222 74" {...FINE} />
          <Ashlar x={156} y={56} w={36} h={24} d={10} fill={GREY} top={PAPER} />
        </g>
      </g>
    </Frame>
  );
}

/** The picture for item `n` of the list. */
export function ItemPicture({ n }: { n: number }) {
  switch (n) {
    case 1:
      return <ItemSamples />;
    case 2:
      return <ItemTrace />;
    case 3:
      return <ItemChronicle />;
    case 4:
      return <ItemLogbook />;
    case 5:
      return <ItemJoint />;
    case 6:
      return <ItemLamp />;
    case 7:
      return <ItemBedding />;
    case 8:
      return <ItemMagnet />;
    case 9:
      return <ItemSection />;
    default:
      return <ItemRoad />;
  }
}

/* Ideas -------------------------------------------------------------------- */

/* The row's four accounts, each a small scene with the same block in it. */

/* Carved: a chisel strikes and a chip flies off the block's corner. */
function IdeaCarved() {
  return (
    <>
      <RowFloor x={56} w={84} />
      <Ashlar x={20} y={34} w={58} h={40} d={14} line={2.2} />
      <path {...AFTER} d="M20 34L34 34L20 46Z" fill={SLATE} />
      <g {...act('translate(12px, 12px) rotate(30deg)', [16, 26])}>
        <path d="M8 22L20 16L22 30Z" {...OUT} strokeWidth={2.2} fill={TONE} />
      </g>
      <g {...act('translate(8px, -8px)')}>
        <Limb d="M60 8L34 30" fill={GREY} w={4.4} />
        <path d="M34 30L29 35" {...OUT} strokeWidth={2.2} />
      </g>
    </>
  );
}

/* Cast: stone is poured into a timber form and rises in it. */
function IdeaCast() {
  return (
    <>
      <RowFloor x={58} w={88} />
      <path d="M22 34L36 25H94L80 34Z" fill={SLATE} />
      <g {...act('translate(0px, 10px)')}>
        <path d="M24 34L38 25H92L78 34Z" fill={GREY} />
      </g>
      <rect x={20} y={34} width={60} height={40} {...OUT} strokeWidth={2.2} fill={SECOND} />
      <path d="M20 44H80M20 54H80M20 64H80" {...FINE} />
      <path d="M80 34L94 25V65L80 74Z" {...OUT} strokeWidth={2.2} fill={SECOND} />
      <path d="M80 34L94 25V65L80 74Z" fill={SHADE} />
      <path d="M20 34L34 25H94" {...OUT} strokeWidth={2.2} />
      <g {...BEFORE}>
        <path d="M70 14Q64 20 62 30" {...OUT} stroke={GREY} strokeWidth={4} />
      </g>
      <Limb d="M112 4L70 14" fill={SECOND} w={4} />
    </>
  );
}

/* Both, in places: two carved blocks, and a cast filling poured between them. */
function IdeaBoth() {
  return (
    <>
      <RowFloor x={64} w={104} />
      <Ashlar x={14} y={34} w={42} h={40} d={12} line={2.2} />
      <Ashlar x={68} y={34} w={42} h={40} d={12} line={2.2} />
      <g {...act('scaleY(0)', [62, 74])}>
        <rect x={56} y={34} width={12} height={40} fill={GREY} />
        <path d="M56 34V74M68 34V74" {...OUT} strokeWidth={2.2} />
      </g>
      <path d="M58 46H66M58 60H66" {...FINE} />
    </>
  );
}

/* Rebuilt: a new block, square and pale, is let down into a gap in an old wall. */
function IdeaRebuilt() {
  return (
    <>
      <RowFloor x={64} w={110} />
      <Stone d="M12 74L14 46Q30 40 48 44L52 74Z" line={2.2} />
      <Stone d="M80 74L78 44Q96 38 114 44L116 74Z" line={2.2} />
      <Stone d="M14 44Q14 30 30 26L48 30L48 42Q30 38 14 44Z" line={2.2} />
      <g {...act('translate(0px, -24px)')}>
        <path d="M64 -30V40" {...OUT} strokeWidth={1.8} />
        <rect x={50} y={40} width={28} height={34} rx={1} {...OUT} strokeWidth={2.2} fill={PAPER} />
        <path d="M58 40V36Q64 30 70 36V40" {...OUT} strokeWidth={1.8} />
      </g>
    </>
  );
}

/**
 * The icon for one idea in the row, by the idea's id. It sits inside a row
 * item whose `--n` is its place in the row, which the loops add to their
 * delay (`mg-seq`), so the icons play from left to right.
 */
export function IdeaIcon({ id }: { id: string }) {
  let picture: ReactNode;
  switch (id) {
    case 'carved':
      picture = <IdeaCarved />;
      break;
    case 'cast':
      picture = <IdeaCast />;
      break;
    case 'both':
      picture = <IdeaBoth />;
      break;
    default:
      picture = <IdeaRebuilt />;
  }
  return (
    <svg
      viewBox="0 0 128 80"
      aria-hidden
      className="mg-seq h-[90px] w-[144px] shrink-0 overflow-visible"
    >
      <g filter={ROUGH}>{picture}</g>
    </svg>
  );
}

/* The timeline ------------------------------------------------------------- */

const STEP = { ...OUT, strokeWidth: 2.2 } as const;

/**
 * The picture for step `step` (0 to 3) of the timeline: a letter posted, a
 * letter read, a conversation, and work logged in the open. Each has one
 * small motion, played in turn along the track, with the mark colour on the
 * part that changes.
 */
export function TimelineIcon({ step, className }: { step: number; className?: string }) {
  const pictures = [
    // Posted: a sheet lifts, and an arrow rises beside it.
    <g key="sent">
      <ellipse cx={26} cy={58.4} rx={17} ry={2.4} fill={SHADOW} />
      <g {...act('translate(0px, 5px)')}>
        <rect x={10} y={10} width={32} height={42} rx={4} {...STEP} fill={PAPER} />
        <path d="M17 21H35M17 29H35M17 37H28" {...FINE} strokeWidth={1.8} />
      </g>
      <g {...AFTER}>
        <g {...act('translate(0px, 10px)')}>
          <path d="M53 44V16M45.5 23.5L53 16L60.5 23.5" {...STEP} stroke={MARK} strokeWidth={3} />
        </g>
      </g>
    </g>,
    // Read: a pair of reading glasses settles on the letter.
    <g key="read">
      <ellipse cx={32} cy={58.6} rx={19} ry={2.4} fill={SHADOW} />
      <rect x={12} y={8} width={34} height={46} rx={4} {...STEP} fill={PAPER} />
      <path d="M19 18H39M19 26H39M19 34H31" {...FINE} strokeWidth={1.8} />
      <g {...act('translate(0px, -18px) rotate(-12deg)', [38, 44])}>
        <circle
          cx={28}
          cy={44}
          r={8}
          {...STEP}
          stroke={MARK}
          strokeWidth={2.8}
          fill={PAPER}
          fillOpacity={0.5}
        />
        <circle
          cx={48}
          cy={44}
          r={8}
          {...STEP}
          stroke={MARK}
          strokeWidth={2.8}
          fill={PAPER}
          fillOpacity={0.5}
        />
        <path d="M36 43Q38 40 40 43" {...STEP} stroke={MARK} strokeWidth={2.4} />
      </g>
    </g>,
    // A conversation: one bubble, then its answer.
    <g key="talk">
      <ellipse cx={32} cy={58.6} rx={19} ry={2.4} fill={SHADOW} />
      <path
        d="M8 12H38Q42 12 42 16V30Q42 34 38 34H20L12 41V34H8Q4 34 4 30V16Q4 12 8 12Z"
        {...STEP}
        fill={PAPER}
      />
      <path d="M11 20H34M11 27H26" {...FINE} strokeWidth={1.8} />
      <g {...AFTER}>
        <g {...act('scale(0.2)', [50, 52])}>
          <path
            d="M26 30H56Q60 30 60 34V46Q60 50 56 50H52V56L45 50H26Q22 50 22 46V34Q22 30 26 30Z"
            {...STEP}
            fill={MARK}
          />
          <path
            d="M29 38H52M29 44H44"
            {...FINE}
            stroke={PAPER}
            strokeOpacity={0.8}
            strokeWidth={1.8}
          />
        </g>
      </g>
    </g>,
    // In the open: a logbook, its lines written in one after another.
    <g key="log">
      <ellipse cx={32} cy={58.6} rx={22} ry={2.4} fill={SHADOW} />
      <path d="M32 14Q20 8 6 12V52Q20 48 32 54Q44 48 58 52V12Q44 8 32 14Z" {...STEP} fill={PAPER} />
      <path d="M32 14V54" {...STEP} strokeWidth={1.8} />
      <path d="M11 22H27M11 30H27M11 38H22" {...FINE} strokeWidth={1.8} />
      {[22, 30, 38, 46].map((y, i) => (
        <path
          key={y}
          d={`M37 ${y}H${y === 46 ? 46 : 53}`}
          {...STEP}
          stroke={MARK}
          strokeWidth={2.6}
          pathLength={1}
          className="mg-pic-draw"
          style={turn(i)}
        />
      ))}
    </g>,
  ];
  return (
    <svg
      viewBox="0 0 64 64"
      aria-hidden
      style={{ '--n': step } as CSSProperties}
      className={cn('mg-seq block', className)}
    >
      <g filter={ROUGH}>{pictures[step] ?? pictures[pictures.length - 1]}</g>
    </svg>
  );
}
