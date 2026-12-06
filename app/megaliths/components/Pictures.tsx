import type { CSSProperties, ReactNode } from 'react';
import { cn } from '@/utils/styles';

/**
 * The page's small pictures: one for each idea in the row (`IdeaIcon`), one
 * for each item in the list (`ItemPicture`) and one for each step of the
 * timeline (`TimelineIcon`). Every item gets its own; none is shared, and
 * none is a stock icon.
 *
 * They share one hand: a bold dark line, flat fills with a little shade, and
 * a soft shadow on the floor. Each is one idea, large in its frame, drawn in
 * the state that tells it (the bone mended, the flower standing); where
 * motion is welcome its loop starts from how things were before and comes
 * to that (`mg-pic-*` in megaliths.css). The accent is on the part the
 * item is about. They are pictures of the idea, not of any result, and they
 * carry no words: the text beside each says what it is, so they are hidden
 * from assistive technology.
 *
 * The page's few props carry from one picture to the next: a dressed block
 * of sandstone, a polygonal block of grey andesite, a timber form, a lens.
 * The accent (green) is only ever on the evidence that decides: the hidden
 * face, the matched layer, the aligned needle, the sealed sample.
 */

/* The hand ------------------------------------------------------------------ */

/* The line and the fills are the sheet's ink and paper (as in "How to
   apply"): dark on light on every page, so a picture is a light object with
   a dark line whether the page's ground is light or dark. */
const EDGE = 'color-mix(in srgb, var(--mg-sheet-ink) 88%, var(--mg-sheet))';
export const OUT = {
  fill: 'none',
  stroke: EDGE,
  strokeWidth: 2.4,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;
/** A lighter line, for a crease, a strand or a seam inside a shape. */
export const FINE = { ...OUT, strokeWidth: 1.5, strokeOpacity: 0.45 } as const;

/** Paper, the second ink at two strengths and at full, and the accent. */
export const PAPER = 'var(--mg-sheet)';
export const TINT = 'color-mix(in srgb, var(--mg-ink-2) 22%, var(--mg-sheet))';
export const TONE = 'color-mix(in srgb, var(--mg-ink-2) 52%, var(--mg-sheet))';
export const SECOND = 'var(--mg-ink-2)';
export const LIT = 'var(--mg-accent)';
/** Two greys, for what is spent, switched off or only there as context. */
export const GREY = 'color-mix(in srgb, var(--mg-sheet-ink) 16%, var(--mg-sheet))';
export const SLATE = 'color-mix(in srgb, var(--mg-sheet-ink) 62%, var(--mg-sheet))';
/** The shaded side of a shape, laid over its fill. */
export const SHADE = 'color-mix(in srgb, var(--mg-sheet-ink) 11%, transparent)';
/** What the format's own marks are coloured (the timeline's track). */
const MARK = 'var(--mg-mark)';
const SHADOW = 'rgb(var(--mg-text-rgb) / 0.11)';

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
      {children}
    </svg>
  );
}

/**
 * What the pictures share: the soft glow, and the shapes a few of them are
 * cut to. `page.tsx` mounts it once, above every section; each picture
 * refers to them by id.
 */
export function PictureDefs() {
  return (
    <svg aria-hidden width={0} height={0} className="absolute">
      <defs>
        <radialGradient id="mg-glow">
          <stop offset="0" stopColor="var(--mg-accent)" stopOpacity="0.55" />
          <stop offset="1" stopColor="var(--mg-accent)" stopOpacity="0" />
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

/** The soft shadow a picture's object stands on in the list. */
const Floor = ({ x, w, y = 108 }: { x: number; w: number; y?: number }) => (
  <ellipse cx={x} cy={y} rx={w / 2} ry={4} fill={SHADOW} />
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

/* 3. The first witnesses in the Andes: under snow-capped peaks, with a
   llama standing by, a chronicle lies open; a fitted Inca wall is sketched
   on one page, stone by stone, and the quill writes the other. */
function ItemChronicle() {
  const stones = [
    'M83 70L99 67L101 80L86 82Z',
    'M103 67L119 70L117 80L104 81Z',
    'M84 86L101 84L102 97L83 98Z',
    'M105 84L119 85L120 97L106 98Z',
  ];
  return (
    <Frame>
      <Floor x={140} w={244} />
      {/* The Andes behind, their peaks under snow. */}
      <path
        d="M6 94L36 52L52 66L84 22L112 58L134 40L160 70L190 28L222 64L244 48L274 94Z"
        fill={GREY}
      />
      <path d="M84 22L74 36L80 33L85 38L89 33L95 37Z" fill={PAPER} />
      <path d="M190 28L180 42L186 39L190 44L195 39L201 42Z" fill={PAPER} />
      <path d="M36 52L28 63L33 60L37 64L42 60Z" fill={PAPER} />
      <path d="M134 40L127 49L131 48L134 51L138 48L141 50Z" fill={PAPER} />
      <path
        d="M6 94L36 52L52 66L84 22L112 58L134 40L160 70L190 28L222 64L244 48L274 94"
        {...OUT}
        strokeWidth={2}
      />
      {/* The chronicle, open. */}
      <path
        d="M70 62V106Q100 101 126 110Q152 101 182 106V62Q152 57 126 66Q100 57 70 62Z"
        {...OUT}
        fill={SECOND}
      />
      <path d="M126 66Q102 57 76 62V101Q102 96 126 104Z" {...OUT} fill={PAPER} />
      <path d="M126 66Q150 57 176 62V101Q150 96 126 104Z" {...OUT} fill={PAPER} />
      <path d="M126 66V104" fill="none" stroke={SHADE} strokeWidth={6} />
      {/* An Inca wall, sketched stone by stone. */}
      {stones.map((d) => (
        <path key={d} d={d} fill={GREY} />
      ))}
      {stones.map((d, i) => (
        <path
          key={`l${d}`}
          d={d}
          {...OUT}
          strokeWidth={1.8}
          pathLength={1}
          className="mg-pic-draw"
          style={turn(i)}
        />
      ))}
      {/* The account, written line by line. */}
      {['M132 70H166', 'M132 77H168', 'M132 84H164', 'M132 91H156'].map((d, i) => (
        <path
          key={d}
          d={d}
          {...FINE}
          strokeOpacity={0.7}
          strokeWidth={1.8}
          pathLength={1}
          className="mg-pic-draw"
          style={turn(i + 4)}
        />
      ))}
      {/* The quill. */}
      <path d="M163 87Q172 62 206 44Q192 74 167 90Z" {...OUT} strokeWidth={2} fill={PAPER} />
      <path d="M158 93L176 72" {...OUT} strokeWidth={1.6} />
      {/* A llama, standing by. */}
      <g>
        <path d="M218 92V106M225 92V106M240 92V106M247 92V106" {...OUT} strokeWidth={3.4} />
        <path
          d="M213 80Q213 72 222 72H242Q252 72 252 80V85Q252 93 243 93H222Q213 93 213 85Z"
          {...OUT}
          strokeWidth={2.2}
          fill={PAPER}
        />
        <path d="M243 76L245 51H253L252 78Z" {...OUT} strokeWidth={2.2} fill={PAPER} />
        <path d="M244 78L251 78L251 76" fill={PAPER} />
        <ellipse cx={254} cy={51} rx={8.5} ry={5} {...OUT} strokeWidth={2.2} fill={PAPER} />
        <path d="M246 47L245 39L250 46M251 46L253 38L255 46" {...OUT} strokeWidth={1.8} />
        <circle cx={255} cy={49.5} r={1.1} fill={EDGE} />
        <path d="M213 77Q207 77 208 83" {...OUT} strokeWidth={2.2} />
      </g>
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

/* 8. The magnetism of the volcanic blocks: a magnetometer's probe held to
   an andesite block, and on its read-out the needles swing, then all point
   one way, as a block that cooled where it stands would make them. */
function ItemMagnet() {
  const needles: [number, number, number][] = [
    [192, 45, 70],
    [220, 45, -120],
    [248, 45, 150],
    [192, 73, -50],
    [220, 73, 100],
    [248, 73, -160],
  ];
  return (
    <Frame>
      <Floor x={140} w={252} />
      {/* The block: andesite, grey, with the pits of a volcanic stone. */}
      <Ashlar x={16} y={46} w={96} h={60} d={18} fill={GREY} top={PAPER} />
      <path
        d="M30 60h.01M46 70h.01M64 58h.01M80 74h.01M36 88h.01M58 94h.01M92 90h.01M98 62h.01M72 86h.01"
        {...OUT}
        strokeWidth={2.6}
        strokeOpacity={0.35}
      />
      {/* The probe, held to the block's face, and its cable. */}
      <path d="M150 54Q166 46 162 72Q158 96 178 92" {...OUT} strokeWidth={2} />
      <Limb d="M102 74L134 61" fill={GREY} w={3} />
      <Limb d="M134 61L150 54" fill={SECOND} w={6} />
      <ellipse cx={100} cy={75} rx={4} ry={10} {...OUT} strokeWidth={2.2} fill={SLATE} />
      <g {...AFTER}>
        <g className="mg-pic-pulse">
          <Glow x={98} y={75} r={18} />
        </g>
      </g>
      {/* The read-out: six needles, swinging, then aligned. */}
      <rect x={172} y={22} width={96} height={74} rx={9} {...OUT} fill={SLATE} />
      <rect x={178} y={28} width={84} height={62} rx={5} fill={PAPER} />
      {needles.map(([x, y, from]) => (
        <g key={`${x}-${y}`}>
          <circle cx={x} cy={y} r={11} {...OUT} strokeWidth={1.8} fill={PAPER} />
          <g {...act(`rotate(${from}deg)`, [x, y])}>
            <g transform={`rotate(-30 ${x} ${y})`}>
              <path d={`M${x} ${y}L${x + 8.5} ${y}L${x} ${y - 2.8}Z`} fill={LIT} />
              <path d={`M${x} ${y}L${x + 8.5} ${y}L${x} ${y + 2.8}Z`} fill={LIT} />
              <path d={`M${x} ${y - 2.8}L${x - 8.5} ${y}L${x} ${y + 2.8}Z`} fill={PAPER} />
              <path
                d={`M${x - 8.5} ${y}L${x} ${y - 2.8}L${x + 8.5} ${y}L${x} ${y + 2.8}Z`}
                {...OUT}
                strokeWidth={1.4}
              />
            </g>
          </g>
          <circle cx={x} cy={y} r={1.5} fill={EDGE} />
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

/* The row's four accounts. Each is one plain scene, large in its tile, with
   the tool that tells it: a chisel, a mould and a sack, a trowel, a crane.
   Carved stone is the warm sandstone; cast stone and plaster are grey. */

/** The floor line every account stands on. */
const IDEA_FLOOR = 106;
const IdeaFloor = ({ x, w }: { x: number; w: number }) => (
  <ellipse cx={x} cy={IDEA_FLOOR + 1} rx={w / 2} ry={3.4} fill={SHADOW} />
);
/** Cast stone and plaster: grey, wet looking. */
const CAST = 'color-mix(in srgb, var(--mg-sheet-ink) 24%, var(--mg-sheet))';
/** Timber: the mould's boards, browner than the sandstone. */
const WOOD =
  'color-mix(in srgb, color-mix(in srgb, var(--mg-mark) 62%, var(--mg-sheet-ink)) 42%, var(--mg-sheet))';
/** A sack of crushed mineral: plain sacking, paler than the timber. */
const SACK =
  'color-mix(in srgb, color-mix(in srgb, var(--mg-mark) 40%, var(--mg-sheet-ink)) 20%, var(--mg-sheet))';
/** A block set last century: clean and pale, in the accent. */
const NEW = 'color-mix(in srgb, var(--mg-accent) 30%, var(--mg-sheet))';

/** A big flat chisel: a broad steel blade and a wooden handle, edge at the origin, pointing down-left. */
function Chisel() {
  return (
    <g>
      {/* The handle. */}
      <path d="M22 -16L44 -31" {...OUT} strokeWidth={13} />
      <path d="M22 -16L44 -31" {...OUT} stroke={SECOND} strokeWidth={8.6} />
      {/* The blade, flaring to its edge. */}
      <path d="M-11 -4L3 15L26 -11L18 -21Z" fill={GREY} />
      <path d="M-11 -4L3 15L8 9L-5 -9Z" fill={PAPER} fillOpacity={0.7} />
      <path d="M-11 -4L3 15L26 -11L18 -21Z" {...OUT} strokeWidth={2.2} />
    </g>
  );
}

/* Quarried, carved, moved: a sandstone block with a corner knocked out, a
   big chisel beside it, and the piece on the ground. The chisel strikes and
   the piece drops. */
function IdeaCarved() {
  // The block: front face, top, the cut and the right side. The corner
  // piece (x 84–110, y 44–64 on the face) is gone; it falls a beat after
  // the chisel lands.
  const fall = act('translate(-38px, -40px) rotate(-24deg)', [150, 96]);
  return (
    <>
      <IdeaFloor x={96} w={164} />
      <path d="M22 44L42 32H104L84 44Z" fill={TINT} />
      <path d="M84 44L104 32V52L84 64Z" fill={TINT} />
      <path d="M84 64L104 52H130L110 64Z" fill={TINT} />
      <path d="M110 64L130 52V94L110 106Z" fill={TONE} />
      <path d="M110 64L130 52V94L110 106Z" fill={SHADE} />
      <path d="M22 44H84V64H110V106H22Z" fill={TONE} />
      {/* Tool marks on the fresh cut. */}
      <path d="M89 46L95 41M93 52L100 46M88 57L94 52" {...FINE} strokeOpacity={0.7} />
      <path
        d="M22 44L42 32H104V52H130V94L110 106H22ZM22 44H84V64H110V106M84 44L104 32M84 64L104 52M110 64L130 52"
        {...OUT}
        strokeWidth={2.2}
      />
      {/* The piece, on the ground; it starts in the corner. */}
      <g
        className={fall.className}
        style={{ ...fall.style, animationDelay: 'calc(var(--n, 0) * 0.7s + 0.35s)' }}
      >
        <g transform="translate(38 40) rotate(24 112 56)">
          <path d="M84 44L104 32H130L110 44Z" fill={TINT} />
          <path d="M110 44L130 32V52L110 64Z" fill={TONE} />
          <path d="M110 44L130 32V52L110 64Z" fill={SHADE} />
          <rect x={84} y={44} width={26} height={20} fill={TONE} />
          <path
            d="M84 44L104 32H130V52L110 64H84ZM84 44H110V64M110 44L130 32"
            {...OUT}
            strokeWidth={2.2}
          />
        </g>
      </g>
      {/* The chisel, its edge at the cut. */}
      <g {...act('translate(12px, -9px) rotate(5deg)', [150, 20])}>
        <g transform="translate(106 48) scale(1.22)">
          <Chisel />
        </g>
      </g>
    </>
  );
}

/* Cast in place: a timber mould, and a man tipping a sack of crushed
   mineral into it; the grey fill rises to the brim. */
function IdeaCast() {
  // The sack, drawn mouth at the origin and laid along x; it is tipped so
  // the mouth points down into the mould.
  const sack = 'M0 -5Q6 -6 9 -9Q22 -16 38 -13Q50 -8 48 2Q46 13 34 14Q20 15 9 9Q6 6 0 5Z';
  return (
    <>
      <IdeaFloor x={98} w={176} />
      {/* The mould's inside: its back and left boards. */}
      <path d="M14 58L36 44H118V92L96 106H14Z" fill={WOOD} />
      <path d="M14 58L36 44H118V92L96 106H14Z" fill={SHADE} />
      <path d="M14 58L36 44V92L14 106Z" fill={SHADE} />
      {/* The fill, rising to just under the brim. */}
      <g {...act('translate(0px, 30px)')}>
        <path d="M14 60L36 46H118V62L96 76H14Z" fill={CAST} />
        {/* The heap where the grains land. */}
        <path d="M62 56Q74 44 88 56Z" fill={CAST} />
        <path d="M62 56Q74 44 88 56" {...FINE} />
      </g>
      {/* The front and right boards, over the fill. */}
      <path d="M96 58L118 44V92L96 106Z" fill={WOOD} />
      <path d="M96 58L118 44V92L96 106Z" fill={SHADE} />
      <path d="M96 58L118 44V92L96 106Z" fill={SHADE} />
      <rect x={14} y={58} width={82} height={48} fill={WOOD} />
      <path d="M14 74H96M14 90H96M96 74L118 60M96 90L118 76" {...OUT} strokeWidth={1.6} />
      <path d="M24 66Q40 64 54 67M50 82Q66 80 84 83M26 98Q42 96 58 99" {...FINE} />
      <path
        d="M14 58L36 44H118V92L96 106H14ZM14 58H96V106M96 58L118 44"
        {...OUT}
        strokeWidth={2.2}
      />
      {/* Stakes holding the boards. */}
      <rect x={18} y={50} width={6} height={56} {...OUT} strokeWidth={2} fill={WOOD} />
      <rect x={86} y={50} width={6} height={56} {...OUT} strokeWidth={2} fill={WOOD} />

      {/* The man: far arm, legs, body, head. */}
      <Limb d="M170 46L153 31L132 21" fill={SECOND} w={5.4} />
      <Limb d="M163 72L159 104" fill={SLATE} w={7} />
      <Limb d="M169 72L174 104" fill={SLATE} w={7} />
      <path
        d="M154 106Q154 101 161 102L162 106ZM171 106L172 102Q179 101 180 106Z"
        {...OUT}
        strokeWidth={2}
        fill={SLATE}
      />
      <path d="M157 46Q166 39 175 45L173 74H159Z" fill={SECOND} />
      <path d="M167 42Q175 43 175 45L173 74H166Z" fill={SHADE} />
      <path d="M157 46Q166 39 175 45L173 74H159Z" {...OUT} strokeWidth={2.2} />
      <circle cx={166} cy={30} r={7.5} fill={TINT} />
      <circle cx={166} cy={30} r={7.5} {...OUT} strokeWidth={2.2} />
      <circle cx={161.6} cy={30.5} r={1.1} fill={EDGE} />
      {/* A cap, its peak to the front. */}
      <path
        d="M158.4 28Q159 20.5 166 20.5Q173 20.5 173.6 28Z"
        {...OUT}
        strokeWidth={2}
        fill={SLATE}
      />
      <path d="M158.6 28H151.5" {...OUT} strokeWidth={2.6} />

      {/* The sack, tipped over the mould: a gathered neck and a full body. */}
      <g transform="translate(86 38) rotate(-24)">
        <path d={sack} fill={SACK} />
        <path d="M14 11Q24 15 34 14Q46 13 48 2Q47 9 40 10Q28 12 14 8Z" fill={SHADE} />
        <path d="M17 -6Q28 -8 40 -6M18 3Q30 2 43 4" {...FINE} />
        <path d={sack} {...OUT} strokeWidth={2.2} />
        <path d="M9 -9Q11 0 9 9" {...OUT} strokeWidth={2} />
      </g>
      {/* The near arm, under the sack. */}
      <Limb d="M160 47L144 55L119 40" fill={SECOND} w={5.4} />

      {/* Grains pouring from the mouth into the mould. */}
      <path d="M85 39L73 55H83L88 42Z" fill={CAST} fillOpacity={0.7} />
      {(
        [
          [84, 42, 1.8],
          [80, 45, 1.6],
          [84, 47, 1.5],
          [78, 49.5, 1.8],
          [82, 51, 1.5],
          [75, 53, 1.7],
          [80, 54.5, 1.5],
        ] as const
      ).map(([cx, cy, r], i) => (
        <circle
          key={i}
          cx={cx}
          cy={cy}
          r={r}
          fill={SLATE}
          className="mg-pic-blink"
          style={turn(i)}
        />
      ))}
    </>
  );
}

/* Both, in places: a carved sandstone block, its tool marks showing, and a
   trowel spreading a grey plaster coat across its face. */
function IdeaBoth() {
  return (
    <>
      <IdeaFloor x={92} w={156} />
      <Ashlar x={24} y={44} w={96} h={62} d={20} line={2.2} />
      {/* Tool marks on the bare stone. */}
      <path
        d="M30 54L38 48M44 56L52 50M30 74L38 68M58 72L66 66M36 94L44 88M76 92L84 86M92 58L100 52M104 80L112 74M96 98L104 92"
        {...FINE}
        strokeOpacity={0.7}
      />
      {/* The coat, spread from the left as the trowel goes. */}
      <g {...act('scaleX(0.02)', [24, 75])}>
        <path d="M24 44H94Q99 58 93 72Q99 88 94 106H24Z" fill={CAST} />
        <path d="M24 44H94Q99 58 93 72Q99 88 94 106H24Z" {...OUT} strokeWidth={2.2} />
        <path
          d="M32 58Q56 54 80 60M32 84Q58 80 84 86"
          {...FINE}
          stroke={PAPER}
          strokeOpacity={0.8}
        />
      </g>
      {/* The trowel, flat on the face: a pointed blade, a bent tang and a handle. */}
      <g {...act('translate(-62px, 0px)')}>
        <path d="M86 66L110 58L124 74L98 92Z" fill={GREY} />
        <path d="M86 66L110 58L124 74L98 92Z" fill={PAPER} fillOpacity={0.35} />
        <path d="M86 66L110 58L124 74L98 92Z" {...OUT} strokeWidth={2.2} />
        <path d="M112 68L126 52L140 44" {...OUT} strokeWidth={2.6} />
        <path d="M140 44L166 28" {...OUT} strokeWidth={12} />
        <path d="M140 44L166 28" {...OUT} stroke={SECOND} strokeWidth={7.6} />
      </g>
    </>
  );
}

/* Rebuilt last century: an old wall of fitted grey stones, and a clean new
   block let down into its gap on a crane's hook. */
function IdeaRebuilt() {
  return (
    <>
      <IdeaFloor x={98} w={172} />
      {/* The old wall: irregular fitted stones either side of the gap. */}
      <Stone d="M14 106L16 70Q38 62 62 66L72 106Z" line={2.2} />
      <Stone d="M18 70Q16 48 34 40L62 44L64 66Q40 62 18 70Z" line={2.2} />
      <Stone d="M124 106L122 64Q150 56 174 62L182 106Z" line={2.2} />
      <Stone d="M122 64L124 42Q146 34 168 40L174 62Q150 56 122 64Z" line={2.2} />
      <path d="M30 86L40 84M146 84L158 86M36 54L46 52M140 50L152 50" {...FINE} />
      {/* The crane's jib across the top. */}
      <path d="M56 2H200M56 10H200M56 2V10" {...OUT} strokeWidth={2.2} />
      <path
        d="M56 10L64 2L72 10L80 2L88 10L96 2L104 10L112 2L120 10L128 2L136 10L144 2L152 10L160 2L168 10L176 2L184 10L192 2L200 10"
        {...FINE}
        strokeOpacity={0.7}
      />
      <rect x={90} y={9} width={14} height={6} rx={1.5} {...OUT} strokeWidth={1.8} fill={SLATE} />
      {/* The cable pays out as the block goes down. */}
      <path {...act('scaleY(0.27)', [97, 15])} d="M97 15V40" {...OUT} strokeWidth={1.8} />
      {/* The new block, square and pale, on its hook. */}
      <g {...act('translate(0px, -22px)')}>
        <path d="M97 40V46Q97 52 91 52Q86 52 86 47" {...OUT} strokeWidth={2.4} />
        <path d="M82 54H112L97 44Z" {...OUT} strokeWidth={1.6} />
        <rect x={74} y={54} width={46} height={52} fill={NEW} />
        <path d="M74 54H120" {...OUT} stroke={PAPER} strokeWidth={3} strokeOpacity={0.8} />
        <rect x={74} y={54} width={46} height={52} {...OUT} strokeWidth={2.2} />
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
    <svg viewBox="0 0 200 120" aria-hidden className="mg-seq block h-auto w-full overflow-visible">
      {picture}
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
      {pictures[step] ?? pictures[pictures.length - 1]}
    </svg>
  );
}
