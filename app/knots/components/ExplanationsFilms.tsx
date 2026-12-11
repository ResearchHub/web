import type { CSSProperties, ReactNode } from 'react';
import { EXPLANATIONS, type Explanation } from '../data/content';
import { COLD, FAINT, INK, WARM } from './StudyGraphics';
import { RELEASE_SHARE, TRACE, tracePath, traceY } from './traces';

/**
 * The seven accounts as seven small films, all on show at once: each a
 * picture of its mechanism holding and then letting go, over the trace a
 * recording would show on that account. All seven run on one clock (7s, the
 * release 40% of the way in), so the eye can go from one to the next and see
 * them part. Drawn holding; the loops are in knots.css (`k-film-*`):
 * `k-film-hold` shows while the knot holds, `k-film-after` once it has let
 * go, `k-film-slow` and `k-film-fade` arrive or ease slowly after it, and
 * `k-film-move` takes a part to `--k-film-to`.
 */

export const to = (transform: string, origin?: string) =>
  ({ '--k-film-to': transform, ...(origin ? { transformOrigin: origin } : {}) }) as CSSProperties;

export function Film({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 240 132" className="block h-auto w-full" aria-hidden>
      {children}
    </svg>
  );
}

export const Glow = ({ x, y, r }: { x: number; y: number; r: number }) => (
  <circle cx={x} cy={y} r={r} fill="url(#k-film-glow)" />
);

interface FilmProps {
  /** Name the parts in plain words, for a reader who has not seen such a picture. */
  labelled?: boolean;
}

/** A plain-word label on a picture, with an optional line to what it names. */
function Label({
  x,
  y,
  line,
  anchor = 'start',
  children,
}: {
  x: number;
  y: number;
  line?: string;
  anchor?: 'start' | 'middle' | 'end';
  children: string;
}) {
  return (
    <>
      {line && <path d={line} {...FAINT} strokeOpacity={0.5} strokeWidth={0.8} />}
      <text x={x} y={y} textAnchor={anchor} className="k-film-label">
        {children}
      </text>
    </>
  );
}

/** Skin, the fascia and the muscle under it, seen in section. */
const Tissue = () => (
  <>
    <path d="M14 24H226" {...INK} />
    <rect x={14} y={80} width={212} height={7} fill="var(--k-text)" fillOpacity={0.1} />
    <path d="M14 80H226M14 87H226" {...INK} strokeOpacity={0.5} />
    <path d="M14 104H226M14 117H226" {...FAINT} />
  </>
);

/* 1. Perforators: an artery pinched shut where it pierces the fascia; it opens and flow floods up. */
function PerforatorFilm({ labelled }: FilmProps) {
  const upper = 'M120 80V50C120 40 104 35 90 31M120 50C120 40 136 35 150 31M120 50V30';
  return (
    <Film>
      <Tissue />
      <path d="M120 132V87" {...INK} strokeWidth={2.4} strokeOpacity={0.8} />
      <g className="k-film-hold">
        <Glow x={120} y={83} r={22} />
        <path d={upper} {...COLD} strokeWidth={2.4} />
      </g>
      <g className="k-film-after">
        <Glow x={120} y={30} r={54} />
        <path d={upper} {...WARM} strokeWidth={2.6} />
        <path
          className="k-film-flow"
          d={`M120 132V87${upper}`}
          {...INK}
          stroke="var(--k-glow)"
          strokeOpacity={1}
          strokeWidth={1.6}
          strokeDasharray="2 10"
        />
      </g>
      <path
        className="k-film-move"
        style={to('translateX(-7px)')}
        d="M112 72C118 79 118 88 112 95"
        {...WARM}
        strokeWidth={2}
      />
      <path
        className="k-film-move"
        style={to('translateX(7px)')}
        d="M128 72C122 79 122 88 128 95"
        {...WARM}
        strokeWidth={2}
      />
      {labelled && (
        <>
          <Label x={16} y={19}>
            skin
          </Label>
          <Label x={16} y={75}>
            fascia, a tough wrapping
          </Label>
          <Label x={16} y={99}>
            muscle
          </Label>
          <Label x={150} y={64} line="M148 62L124 60">
            blood vessel
          </Label>
          <g className="k-film-hold">
            <Label x={142} y={99} line="M140 96L130 89">
              squeezed shut here
            </Label>
          </g>
        </>
      )}
    </Film>
  );
}

/* 2. Vascular latch: a small artery seen end on, its muscle clamped; it eases and the bore widens. */
function LatchFilm({ labelled }: FilmProps) {
  return (
    <Film>
      <path d="M14 28C70 20 170 36 226 28M14 106C70 114 170 98 226 106" {...FAINT} />
      <circle cx={120} cy={66} r={37} {...INK} strokeOpacity={0.5} />
      <circle className="k-film-fade" cx={120} cy={66} r={27} {...WARM} strokeWidth={8} />
      <g className="k-film-slow">
        <Glow x={120} y={66} r={30} />
      </g>
      <g className="k-film-move-slow" style={to('scale(2.5)')}>
        <circle
          cx={120}
          cy={66}
          r={8}
          {...COLD}
          strokeWidth={2}
          fill="var(--k-night-2)"
          vectorEffect="non-scaling-stroke"
        />
        <circle
          className="k-film-slow"
          cx={120}
          cy={66}
          r={8}
          {...WARM}
          strokeWidth={2}
          fill="var(--k-amber)"
          fillOpacity={0.28}
          vectorEffect="non-scaling-stroke"
        />
      </g>
      {labelled && (
        <>
          <Label x={120} y={16} anchor="middle">
            a small blood vessel, seen end on
          </Label>
          <Label x={170} y={46} line="M168 44L146 53">
            ring of muscle
          </Label>
          <Label x={170} y={94} line="M168 91L128 70">
            the opening
          </Label>
        </>
      )}
    </Film>
  );
}

/* 3. Trigger points: a contraction knot on a taut band of muscle; it eases and the fibres lie flat. */
function TriggerFilm({ labelled }: FilmProps) {
  return (
    <Film>
      {[28, 41, 91, 104].map((y) => (
        <path key={y} d={`M14 ${y}H226`} {...FAINT} />
      ))}
      <path
        className="k-film-move-slow"
        style={to('scaleY(0.1)', 'bottom')}
        d="M14 54H80C98 54 102 42 120 42C138 42 142 54 160 54H226"
        {...INK}
        strokeOpacity={0.42}
        vectorEffect="non-scaling-stroke"
      />
      <path
        className="k-film-move-slow"
        style={to('scaleY(0.1)', 'top')}
        d="M14 78H80C98 78 102 90 120 90C138 90 142 78 160 78H226"
        {...INK}
        strokeOpacity={0.42}
        vectorEffect="non-scaling-stroke"
      />
      <path
        d="M188 8C180 32 160 46 134 60"
        {...INK}
        strokeOpacity={0.45}
        strokeDasharray="0.5 4.5"
      />
      <g className="k-film-hold">
        <Glow x={120} y={66} r={32} />
      </g>
      <path d="M14 66H226" {...INK} strokeOpacity={0.3} />
      <path className="k-film-fade" d="M14 66H226" {...WARM} strokeWidth={2.4} />
      <ellipse
        className="k-film-move-slow"
        style={to('scale(0.22)')}
        cx={120}
        cy={66}
        rx={17}
        ry={10}
        fill="var(--k-amber)"
      />
      {labelled && (
        <>
          <Label x={16} y={22}>
            muscle fibres
          </Label>
          <Label x={16} y={62}>
            tight band
          </Label>
          <Label x={196} y={12}>
            nerve
          </Label>
          <g className="k-film-hold">
            <Label x={120} y={37} anchor="middle">
              lump
            </Label>
          </g>
        </>
      )}
    </Film>
  );
}

/* 4. Densification: two fascial layers stuck by what lies between; it thins and they slide again. */
function DensificationFilm({ labelled }: FilmProps) {
  const layer = (y: number) => (
    <>
      <rect
        x={-40}
        y={y}
        width={320}
        height={11}
        {...INK}
        strokeOpacity={0.6}
        fill="var(--k-night-3)"
      />
      {Array.from({ length: 16 }, (_, i) => -30 + i * 20).map((x) => (
        <path key={x} d={`M${x} ${y + 2.5}l6 6`} {...FAINT} />
      ))}
    </>
  );
  return (
    <Film>
      <rect
        className="k-film-fade"
        x={0}
        y={47}
        width={240}
        height={39}
        fill="var(--k-warm)"
        fillOpacity={0.16}
      />
      <g className="k-film-fade" {...WARM} strokeWidth={1.4}>
        {Array.from({ length: 12 }, (_, i) => 21 + i * 18).map((x) => (
          <path key={x} d={`M${x} 47C${x + 6} 58 ${x - 6} 74 ${x} 86`} />
        ))}
      </g>
      <g className="k-film-glide">{layer(36)}</g>
      {layer(86)}
      <path
        className="k-film-after"
        d="M92 20H148M140 14L148 20L140 26"
        {...WARM}
        strokeWidth={1.8}
      />
      {labelled && (
        <>
          <Label x={16} y={30}>
            one layer
          </Label>
          <Label x={16} y={110}>
            the layer under it
          </Label>
          <Label x={120} y={126} anchor="middle">
            the fluid between them
          </Label>
        </>
      )}
    </Film>
  );
}

/* 5. Nerves: a sensitised nerve where it pierces the fascia, firing; its firing falls. */
function NerveFilm({ labelled }: FilmProps) {
  const nerve =
    'M92 132C98 110 106 96 110 83C114 68 116 58 118 50C114 40 106 34 96 30M118 50C126 42 138 34 148 29';
  return (
    <Film>
      <Tissue />
      <path d={nerve} {...INK} strokeOpacity={0.6} strokeDasharray="0.5 4.5" />
      <g className="k-film-hold">
        <Glow x={110} y={83} r={24} />
      </g>
      <path className="k-film-fade" d={nerve} {...WARM} strokeWidth={1.8} />
      <ellipse className="k-film-fade" cx={110} cy={83.5} rx={13} ry={5.5} {...WARM} />
      <g className="k-film-hold" {...WARM} strokeWidth={1.5}>
        <path className="k-film-spark" d="M128 76l8 -7l-2 9l9 -6" />
        <path
          className="k-film-spark"
          style={{ animationDelay: '-0.2s' }}
          d="M132 46l8 -7l-2 9l9 -6"
        />
        <path
          className="k-film-spark"
          style={{ animationDelay: '-0.4s' }}
          d="M70 42l8 -7l-2 9l9 -6"
        />
      </g>
      {labelled && (
        <>
          <Label x={16} y={19}>
            skin
          </Label>
          <Label x={16} y={75}>
            fascia, a tough wrapping
          </Label>
          <Label x={16} y={99}>
            muscle
          </Label>
          <Label x={160} y={46} line="M158 43L142 33">
            nerve
          </Label>
          <g className="k-film-hold">
            <Label x={130} y={99} line="M128 96L119 89">
              over-sensitive here
            </Label>
          </g>
        </>
      )}
    </Film>
  );
}

/** One motor unit firing: a spike every so often. */
const SPIKES = (() => {
  let d = 'M108 40';
  for (let x = 116; x <= 212; x += 16) d += `H${x}V16H${x + 3}V40`;
  return `${d}H226`;
})();

/* 6. Motor switch: a few motor units switched on from the cord, and firing; switched off, they fall silent. */
function MotorFilm({ labelled }: FilmProps) {
  const fibres = [58, 68, 78];
  return (
    <Film>
      <rect x={20} y={56} width={46} height={24} rx={12} {...INK} />
      <g className="k-film-move" style={to('translateX(-22px)')}>
        <circle cx={54} cy={68} r={8} {...INK} strokeOpacity={0.9} fill="var(--k-night-3)" />
        <circle className="k-film-hold" cx={54} cy={68} r={8} fill="var(--k-amber)" />
      </g>
      <path d="M66 68H108" {...INK} strokeOpacity={0.6} strokeDasharray="0.5 4.5" />
      {fibres.map((y) => (
        <path key={y} d={`M108 ${y}H226`} {...INK} strokeOpacity={0.3} />
      ))}
      <path d="M108 100H226M108 112H226" {...FAINT} />
      <path className="k-film-after" d="M108 40H226" {...INK} strokeOpacity={0.45} />
      <g className="k-film-hold">
        {fibres.map((y) => (
          <path key={y} d={`M108 ${y}H226`} {...WARM} strokeWidth={2} />
        ))}
        <path d={SPIKES} {...WARM} strokeLinejoin="miter" />
        <path
          className="k-film-flow"
          d="M66 68H108"
          {...INK}
          stroke="var(--k-glow)"
          strokeOpacity={1}
          strokeWidth={3}
          strokeDasharray="2 22"
        />
      </g>
      {labelled && (
        <>
          <Label x={14} y={95}>
            a switch, in the
          </Label>
          <Label x={14} y={104}>
            spinal cord
          </Label>
          <Label x={226} y={93} anchor="end">
            muscle fibres
          </Label>
          <Label x={226} y={10} anchor="end">
            their signals
          </Label>
        </>
      )}
    </Film>
  );
}

const BRAIN =
  'M478 336C474 320,488 310,500 314C512 308,528 320,522 336C530 348,514 358,500 354C486 358,470 348,478 336Z';

/* 7. Perception: the felt knot is made in the brain; at the spot itself there is nothing to change. */
function PerceptionFilm({ labelled }: FilmProps) {
  return (
    <Film>
      <g className="k-film-hold">
        <Glow x={120} y={38} r={42} />
      </g>
      <g transform="translate(-380 -296)">
        <path d="M500 354V376" {...INK} strokeWidth={4} strokeOpacity={0.35} />
        <path d={BRAIN} {...INK} />
        <path
          d="M500 316V352M488 330C494 332,494 340,488 342M512 330C506 332,506 340,512 342"
          {...FAINT}
        />
        <path className="k-film-fade" d={BRAIN} {...WARM} strokeWidth={1.8} />
      </g>
      <path d="M120 82V96" {...INK} strokeOpacity={0.5} strokeDasharray="0.5 4.5" />
      <path d="M30 98H210" {...INK} />
      <path d="M30 109H210M30 120H210" {...FAINT} />
      <circle cx={120} cy={109} r={9} {...INK} strokeOpacity={0.4} strokeDasharray="2 4" />
      {labelled && (
        <>
          <Label x={152} y={36} line="M150 34L140 36">
            brain
          </Label>
          <Label x={32} y={93}>
            skin
          </Label>
          <Label x={120} y={130} anchor="middle">
            the sore spot: nothing here
          </Label>
        </>
      )}
    </Film>
  );
}

const FILMS: Record<string, (props: FilmProps) => ReactNode> = {
  perforators: PerforatorFilm,
  latch: LatchFilm,
  trigger: TriggerFilm,
  densification: DensificationFilm,
  nerves: NerveFilm,
  motor: MotorFilm,
  perception: PerceptionFilm,
};

/** The picture of one account's mechanism, by the account's id; nothing for an unknown one. */
export function MechanismFilm({ id, labelled }: { id: string } & FilmProps) {
  const Picture = FILMS[id];
  return Picture ? <Picture labelled={labelled} /> : null;
}

/** The warm glow the films share. Mount once on a page that shows them. */
export function FilmDefs() {
  return (
    <svg aria-hidden width={0} height={0} className="absolute">
      <defs>
        <radialGradient id="k-film-glow">
          <stop offset="0" stopColor="var(--k-amber)" stopOpacity="0.7" />
          <stop offset="0.55" stopColor="var(--k-warm)" stopOpacity="0.22" />
          <stop offset="1" stopColor="var(--k-rose)" stopOpacity="0" />
        </radialGradient>
      </defs>
    </svg>
  );
}

const LANE = { h: 56, top: 8, bottom: 48 };
const RELEASE_LEFT = `${RELEASE_SHARE * 100}%`;

/** The trace under a film: what a recording would show, drawn in step with it. */
function FilmTrace({ kind }: { kind?: Explanation['trace'] }) {
  const line = {
    fill: 'none',
    strokeLinejoin: 'round',
    strokeLinecap: 'round',
    vectorEffect: 'non-scaling-stroke',
  } as const;
  return (
    <div className="relative mt-3 h-[56px] border-b border-[color:var(--k-line)]">
      <span
        aria-hidden
        className="absolute inset-y-0 border-l border-dashed border-[color:rgb(255_186_77/0.55)]"
        style={{ left: RELEASE_LEFT }}
      />
      <span className="k-film-ink absolute inset-0">
        <svg
          viewBox={`0 0 ${TRACE.w} ${LANE.h}`}
          preserveAspectRatio="none"
          className="block h-full w-full"
          aria-hidden
        >
          {kind ? (
            <>
              <path
                d={tracePath(kind, TRACE.left, TRACE.release, LANE.top, LANE.bottom)}
                stroke="var(--k-cold)"
                strokeWidth={1.8}
                {...line}
              />
              <path
                d={tracePath(kind, TRACE.release, TRACE.right, LANE.top, LANE.bottom)}
                stroke="var(--k-warm)"
                strokeWidth={2}
                {...line}
              />
            </>
          ) : (
            // The recording no one has made: it stops at the release.
            <path
              d={tracePath('flat', TRACE.left, TRACE.release, LANE.top, LANE.bottom)}
              stroke="var(--k-cold)"
              strokeWidth={1.8}
              {...line}
            />
          )}
        </svg>
        {kind && (
          <span
            aria-hidden
            className="absolute h-[7px] w-[7px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--k-amber)]"
            style={{
              left: RELEASE_LEFT,
              top: `${(traceY(kind, TRACE.release, LANE.top, LANE.bottom) / LANE.h) * 100}%`,
            }}
          />
        )}
      </span>
    </div>
  );
}

function FilmCard({ account, index }: { account: Explanation; index: number }) {
  return (
    <li className="flex w-[80%] shrink-0 snap-center flex-col overflow-hidden rounded-[14px] border border-[color:var(--k-line)] bg-[var(--k-night-2)] mobile:w-auto">
      <div className="border-b border-[color:var(--k-line)] bg-[radial-gradient(80%_90%_at_50%_40%,rgb(var(--k-cold-rgb)/0.13),rgb(var(--k-cold-rgb)/0.03)_70%)] px-3 py-3">
        <MechanismFilm id={account.id} />
      </div>
      <div className="flex flex-1 flex-col p-4 tablet:p-5">
        <p className="k-mono text-[10px] text-[var(--k-mute)]">
          {String(index + 1).padStart(2, '0')}
        </p>
        <h3 className="k-serif mt-1.5 text-[27px] leading-none tablet:text-[29px]">
          {account.name}
        </h3>
        <p className="mt-2.5 text-[13.5px] leading-[1.5] text-[var(--k-soft)]">{account.claim}</p>
        <div className="mt-auto pt-5">
          <p className="k-mono text-[9.5px] text-[var(--k-mute)]">At release</p>
          <p className="k-serif mt-1 text-[22px] leading-[1.05]">
            <em>{account.shows}</em>
          </p>
          <FilmTrace kind={account.trace} />
          <p className="k-mono mt-2 text-[9.5px] text-[var(--k-mute)]">{account.measure}</p>
        </div>
      </div>
    </li>
  );
}

export function ExplanationsFilms() {
  return (
    <div className="k-reveal mt-12 tablet:mt-16">
      <FilmDefs />
      {/* On phones the films sit in a row to swipe through; wider, a grid. */}
      <ol className="-mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-2 [scrollbar-width:none] mobile:mx-0 mobile:grid mobile:grid-cols-2 mobile:gap-4 mobile:overflow-visible mobile:px-0 mobile:pb-0 content-md:grid-cols-4 [&::-webkit-scrollbar]:hidden">
        {EXPLANATIONS.map((account, i) => (
          <FilmCard key={account.id} account={account} index={i} />
        ))}
        {/* The eighth frame: the recording itself, which stops at the release. */}
        <li className="flex w-[80%] shrink-0 snap-center flex-col rounded-[14px] border border-dashed border-[color:var(--k-line-2)] p-4 mobile:w-auto tablet:p-5">
          <p className="k-mono text-[10px] text-[var(--k-amber)]">The recording</p>
          <p className="k-serif mt-3 text-[30px] leading-[1.04] tablet:text-[34px]">
            Seven predictions. As far as is known, no one has <em>made it.</em>
          </p>
          <div className="mt-auto pt-5">
            <FilmTrace />
            <p className="k-mono mt-2 text-[9.5px] text-[var(--k-mute)]">
              Any instrument, at the moment of release
            </p>
          </div>
        </li>
      </ol>
      <p className="mt-5 text-[12.5px] leading-[1.55] text-[var(--k-mute)]">
        Each account is summarised from the project’s own site. The pictures and the traces are
        schematic: they show what each account expects, and are not measurements.
      </p>
    </div>
  );
}
