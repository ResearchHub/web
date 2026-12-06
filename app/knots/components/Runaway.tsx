import { RUNAWAY } from '../data/content';
import { WriteLetterButton } from './Actions';
import { Lead, Section, SectionHead } from './Parts';
import { StudyRow } from './Studies';

const CHAIN = Array.from({ length: 9 }, (_, i) => 48 + i * 58);

/**
 * An ordinary release above runaway release: one ring that spreads and
 * settles, and a chain in which each release sets off the next and does not
 * stop. Drawn still; looped where motion is welcome (knots.css, `k-chain`).
 */
function ChainFigure() {
  return (
    <div className="k-reveal rounded-[14px] border border-[color:var(--k-line)] bg-[var(--k-night-2)] p-5 tablet:p-7">
      <svg viewBox="0 0 560 250" className="block h-auto w-full overflow-visible" role="img">
        <title>
          Above, one release: a single ring spreads from a knot and settles. Below, runaway release:
          a row of knots, each release setting off the next, without end.
        </title>
        <g className="k-once">
          <path d="M20 62H540" stroke="var(--k-text)" strokeOpacity={0.14} />
          <circle
            className="k-ring"
            cx={280}
            cy={62}
            r={22}
            fill="none"
            stroke="var(--k-amber)"
            strokeWidth={1.4}
            opacity={0.5}
          />
          <circle className="k-dot" cx={280} cy={62} r={6} fill="var(--k-cold)" />
        </g>
        <g className="k-chain">
          <path d="M20 184H540" stroke="var(--k-text)" strokeOpacity={0.14} />
          {CHAIN.map((x, i) => (
            <g key={x} style={{ '--i': i } as React.CSSProperties}>
              <circle
                className="k-ring"
                cx={x}
                cy={184}
                r={20}
                fill="none"
                stroke="var(--k-warm)"
                strokeWidth={1.4}
                opacity={0.4}
              />
              <circle className="k-dot" cx={x} cy={184} r={6} fill="var(--k-cold)" />
            </g>
          ))}
        </g>
      </svg>
    </div>
  );
}

/**
 * The call's second, smaller question: what runaway release is, with the
 * chain figure beside it, then its two studies (12 and 13), laid out like the
 * eleven above. The list's invitation to suggest a study not listed closes
 * it, as the end of all thirteen.
 */
export function Runaway() {
  return (
    <Section
      id="runaway"
      labelledBy="runaway-title"
      className="border-t border-[color:var(--k-line)]"
    >
      <div className="grid grid-cols-1 items-center gap-x-16 gap-y-10 content-md:grid-cols-12">
        <div className="content-md:col-span-7">
          <SectionHead id="runaway-title">
            Runaway release: when it cannot be set <em>down.</em>
          </SectionHead>
          <Lead>
            Two informal reports describe a rarer process that can follow forceful, long work at
            clearing knots, in contemplative practice or in somatic work. Past some point, releases
            come in chains and the process can no longer be set down; it runs on over months or
            years. It is arduous and can be dangerous, above all for someone facing it alone.
          </Lead>
          <p className="k-reveal k-prose mt-4 max-w-[36em]">
            No study of it as such is known, so describing it comes first. It may be recorded under
            other names: studies of meditation-related difficulty describe currents of energy and
            involuntary movement (Lindahl 2017) and energy-like somatic experiences (Cooper 2021).
          </p>
        </div>
        <div className="content-md:col-span-5">
          <ChainFigure />
        </div>
      </div>

      <ol className="mt-16 space-y-16 tablet:mt-24 tablet:space-y-28">
        {RUNAWAY.studies.map((study, i) => (
          <StudyRow key={study.n} study={study} flip={i % 2 === 1} />
        ))}
      </ol>

      <div className="mx-auto mt-16 max-w-[40em] border-t border-[color:var(--k-line)] pt-14 text-center tablet:mt-28 tablet:pt-20">
        <h3 className="k-reveal k-serif text-[clamp(27px,2.7vw,38px)] leading-[1.08]">
          Or suggest a new study.
        </h3>
        <p className="k-reveal mx-auto mt-3 max-w-[30em] text-[16px] leading-[1.6] text-[var(--k-soft)]">
          Anything that might help tell what a knot is.
        </p>
        <div className="mt-7 flex justify-center">
          <WriteLetterButton />
        </div>
      </div>
    </Section>
  );
}
