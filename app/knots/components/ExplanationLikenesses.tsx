import type { ReactNode } from 'react';
import { COLD, FAINT, INK, WARM } from './StudyGraphics';
import { Film, Glow, to } from './ExplanationsFilms';

/**
 * An everyday likeness for each of the seven accounts, for a reader who has
 * never seen a section through tissue: a kinked hose, a light left on. Each
 * holds and then lets go on the same clock as the films (knots.css,
 * `k-film-*`). They are aids to the reader, not claims the accounts make.
 */

/** A length of hose: an outline with the night showing through. */
function Hose({ d, width = 10 }: { d: string; width?: number }) {
  return (
    <>
      <path d={d} {...INK} strokeWidth={width} />
      <path d={d} {...INK} stroke="var(--k-night-2)" strokeOpacity={1} strokeWidth={width - 2.8} />
    </>
  );
}

/* 1. A pinched blood vessel: a kinked garden hose. Unkinked, the water runs. */
function KinkedHose() {
  return (
    <Film>
      <g className="k-film-hold">
        <Hose d="M-6 70H100L116 44L126 70H190" />
        <Glow x={118} y={56} r={20} />
        <path d="M108 40L116 30M118 38V26M128 40L134 31" {...WARM} strokeWidth={1.6} />
        <circle cx={214} cy={84} r={2.4} fill="var(--k-cold)" />
      </g>
      <g className="k-film-after">
        <Hose d="M-6 70H190" />
        <path
          className="k-film-flow"
          d="M-6 70H190"
          {...INK}
          stroke="var(--k-glow)"
          strokeOpacity={1}
          strokeWidth={1.8}
          strokeDasharray="2 10"
        />
        <Glow x={226} y={70} r={26} />
        <path
          d="M212 66L238 54M213 70H240M212 74L238 86"
          {...WARM}
          strokeWidth={1.8}
          strokeDasharray="5 4"
        />
      </g>
      <path d="M190 62L208 57V83L190 78Z" {...INK} fill="var(--k-night-3)" />
    </Film>
  );
}

/* 2. A clamped blood vessel: a clamp left on a hose. Eased off, the flow creeps back. */
function ClampedHose() {
  return (
    <Film>
      <g className="k-film-hold">
        <path
          d="M-6 56H92C104 56 106 64 120 64C134 64 136 56 148 56H246M-6 80H92C104 80 106 72 120 72C134 72 136 80 148 80H246"
          {...INK}
        />
      </g>
      <g className="k-film-slow">
        <path d="M-6 56H246M-6 80H246" {...INK} />
        <path
          className="k-film-flow"
          d="M-6 68H246"
          {...INK}
          stroke="var(--k-glow)"
          strokeOpacity={1}
          strokeWidth={1.8}
          strokeDasharray="2 10"
        />
      </g>
      <g className="k-film-move-slow" style={to('translateY(-10px)')}>
        <path d="M120 54V28M108 28H132" {...INK} strokeWidth={2} />
        <rect x={104} y={53} width={32} height={9} rx={2} {...WARM} fill="var(--k-night-3)" />
      </g>
      <g className="k-film-move-slow" style={to('translateY(10px)')}>
        <rect x={104} y={74} width={32} height={9} rx={2} {...WARM} fill="var(--k-night-3)" />
        <path d="M120 83V98M100 98H140" {...INK} strokeWidth={2} />
      </g>
    </Film>
  );
}

/* 3. A tiny cramp in a muscle: a snag pulled tight in a rope. Worked loose, it lies straight. */
function SnaggedRope() {
  return (
    <Film>
      <g className="k-film-hold">
        <path
          d="M-6 54H84C104 54 108 66 120 66C132 66 136 54 156 54H246M-6 66H246M-6 78H84C104 78 108 66 120 66C132 66 136 78 156 78H246"
          {...INK}
          strokeWidth={2.4}
        />
        <Glow x={120} y={66} r={30} />
        <ellipse cx={120} cy={66} rx={11} ry={8} fill="var(--k-amber)" />
        <path
          d="M113 61L127 71M127 61L113 71"
          {...INK}
          stroke="var(--k-night)"
          strokeOpacity={0.7}
        />
      </g>
      <g className="k-film-slow">
        <path d="M-6 54H246M-6 66H246M-6 78H246" {...INK} strokeWidth={2.4} />
      </g>
      <path d="M-6 42H246M-6 90H246" {...FAINT} />
    </Film>
  );
}

/* 4. Layers stuck together: honey between two plates. Thinned, the plates slide. */
function HoneyPlates() {
  const plate = (y: number) => (
    <rect x={-40} y={y} width={320} height={12} rx={3} {...INK} fill="var(--k-night-3)" />
  );
  return (
    <Film>
      <g className="k-film-fade">
        <rect x={0} y={50} width={240} height={34} fill="var(--k-amber)" fillOpacity={0.14} />
        {[34, 66, 98, 130, 162, 194].map((x, i) => (
          <path
            key={x}
            d={`M${x} 50C${x + (i % 2 ? 7 : -7)} 62 ${x + (i % 2 ? -7 : 7)} 72 ${x} 84`}
            {...WARM}
            strokeWidth={7}
            strokeOpacity={0.8}
          />
        ))}
      </g>
      <g className="k-film-glide">
        {plate(38)}
        <path d="M60 44H84M150 44H174" {...FAINT} />
      </g>
      {plate(84)}
      <path
        className="k-film-after"
        d="M92 22H148M140 16L148 22L140 28"
        {...WARM}
        strokeWidth={1.8}
      />
    </Film>
  );
}

/* 5. An irritated nerve: a smoke alarm that goes off at toast. Calmed, it stops. */
function SmokeAlarm() {
  return (
    <Film>
      <path d="M40 18H200" {...FAINT} />
      <circle cx={120} cy={62} r={32} {...INK} />
      <circle cx={120} cy={62} r={20} {...FAINT} />
      <path d="M106 62H134M110 54H130M110 70H130" {...FAINT} />
      <circle cx={120} cy={40} r={2.6} {...INK} strokeOpacity={0.5} />
      <g className="k-film-hold">
        <Glow x={120} y={62} r={42} />
        <circle className="k-film-spark" cx={120} cy={40} r={2.6} fill="var(--k-amber)" />
        <g {...WARM} strokeWidth={2}>
          <path className="k-film-spark" d="M78 44Q68 62 78 80M162 44Q172 62 162 80" />
          <path
            className="k-film-spark"
            style={{ animationDelay: '-0.3s' }}
            d="M64 36Q50 62 64 88M176 36Q190 62 176 88"
          />
        </g>
      </g>
    </Film>
  );
}

/* 6. A muscle switch stuck on: a light left on. Switched off, it goes dark. */
function LightLeftOn() {
  return (
    <Film>
      <rect x={34} y={36} width={38} height={60} rx={7} {...INK} />
      <rect x={45} y={48} width={16} height={36} rx={4} {...FAINT} />
      <g className="k-film-move" style={to('translateY(18px)')}>
        <rect x={46} y={49} width={14} height={16} rx={3} {...INK} fill="var(--k-night-3)" />
        <rect
          className="k-film-hold"
          x={46}
          y={49}
          width={14}
          height={16}
          rx={3}
          fill="var(--k-amber)"
        />
      </g>
      <path d="M72 66H150" {...INK} strokeOpacity={0.5} strokeDasharray="0.5 4.5" />
      <path
        d="M176 82V76C164 70 158 60 158 50A18 18 0 0 1 194 50C194 60 188 70 176 76M168 84H184M169 90H183"
        {...INK}
      />
      <g className="k-film-hold">
        <Glow x={176} y={50} r={44} />
        <path
          d="M176 76C164 70 158 60 158 50A18 18 0 0 1 194 50C194 60 188 70 176 76Z"
          {...WARM}
          fill="var(--k-amber)"
          fillOpacity={0.3}
        />
        <path
          d="M176 22V12M150 30L143 23M202 30L209 23M140 50H130M212 50H222"
          {...WARM}
          strokeWidth={1.8}
        />
      </g>
    </Film>
  );
}

/* 7. A feeling made by the brain: your phone buzzing when it didn't. Nothing there changes. */
function PhantomBuzz() {
  return (
    <Film>
      <rect x={96} y={18} width={48} height={96} rx={9} {...INK} />
      <rect x={102} y={28} width={36} height={68} rx={3} {...FAINT} />
      <path d="M113 104H127" {...INK} strokeOpacity={0.5} />
      <circle cx={120} cy={62} r={8} {...INK} strokeOpacity={0.4} strokeDasharray="2 4" />
      <g className="k-film-hold">
        <Glow x={120} y={62} r={44} />
        <g {...WARM} strokeWidth={2} strokeDasharray="3 5">
          <path className="k-film-spark" d="M84 42Q76 62 84 82M156 42Q164 62 156 82" />
          <path
            className="k-film-spark"
            style={{ animationDelay: '-0.3s' }}
            d="M70 34Q58 62 70 90M170 34Q182 62 170 90"
          />
        </g>
      </g>
      <path d="M28 114H212" {...COLD} strokeOpacity={0.25} />
    </Film>
  );
}

const LIKENESSES: Record<string, () => ReactNode> = {
  perforators: KinkedHose,
  latch: ClampedHose,
  trigger: SnaggedRope,
  densification: HoneyPlates,
  nerves: SmokeAlarm,
  motor: LightLeftOn,
  perception: PhantomBuzz,
};

/** The everyday likeness for one account, by the account's id; nothing for an unknown one. */
export function Likeness({ id }: { id: string }) {
  const Picture = LIKENESSES[id];
  return Picture ? <Picture /> : null;
}
