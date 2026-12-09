import { useId } from 'react';
import css from './NeonSkyway.module.css';

// Trace the two rails in the painting; the first example switches them on.
const rails =
  'M70 1010Q187 955 331 909C490 856 532 817 475 786S426 739 489 725S630 696 584 677S439 650 551 631 ' +
  'M170 1009Q243 949 365 912C514 856 550 817 495 784S452 741 510 723S644 694 598 674S468 650 569 631';

export default function NeonSkyway({ step, complete }: { step: number; complete: boolean }) {
  const id = `skyway-${useId()}`;
  const ref = (name: string) => `url(#${id}-${name})`;
  const lit = (stage: number) => complete || step >= stage;

  return (
    <svg viewBox="0 0 1024 810" aria-hidden="true" focusable="false">
      <defs>
        <image id={`${id}-car`} href="/future-neon-coupe.webp" width="1024" height="576" />
        <linearGradient id={`${id}-rail`} x1="0" y1="1" x2="1" y2="0">
          <stop stopColor="#406eff" stopOpacity="0" />
          <stop offset=".35" stopColor="#5ad6ff" />
          <stop offset=".8" stopColor="#c0f6ff" />
          <stop offset="1" stopColor="#85a6ff" stopOpacity=".4" />
        </linearGradient>
        <linearGradient id={`${id}-wake`}>
          <stop stopColor="#7a90ff" stopOpacity="0" />
          <stop offset=".7" stopColor="#5bc5ff" stopOpacity=".34" />
          <stop offset="1" stopColor="#cbf9ff" stopOpacity=".78" />
        </linearGradient>
        {complete && (
          <>
            <radialGradient id={`${id}-halo`}>
              <stop stopColor="#fff5c3" stopOpacity=".95" />
              <stop offset=".28" stopColor="#ffce69" stopOpacity=".67" />
              <stop offset=".61" stopColor="#ffae49" stopOpacity=".22" />
              <stop offset="1" stopColor="#ffa145" stopOpacity="0" />
            </radialGradient>
            <radialGradient id={`${id}-core`} cx=".4" cy=".35" r=".72">
              <stop stopColor="#fffbe0" />
              <stop offset=".42" stopColor="#ffebaa" />
              <stop offset=".78" stopColor="#ffc163" />
              <stop offset="1" stopColor="#a75c25" />
            </radialGradient>
          </>
        )}
      </defs>
      <g transform="translate(0 -38) scale(1 .88)">
        <image href="/future-neon-skyline.webp" width="1024" height="1024" />
        <g
          className={css.arrival}
          data-lit={lit(1)}
          fill="none"
          stroke={ref('rail')}
          strokeLinecap="round"
        >
          <path d={rails} strokeWidth="9" opacity=".17" />
          <path d={rails} strokeWidth="2.6" />
        </g>
      </g>

      <g className={css.arrival} data-lit={lit(2)}>
        <g className={css.cruiser}>
          <g transform="translate(716 419) scale(-.20 .20) rotate(-5 500 290)" opacity=".86">
            <path d="M-311 261Q-91 295 102 274L99 287Q-116 316-311 267Z" fill={ref('wake')} />
            <use href={`#${id}-car`} />
          </g>
        </g>
      </g>

      <g transform="translate(141 42) rotate(-8 390 260) scale(.80)">
        <g className={css.hover}>
          <g className={css.arrival} data-lit={lit(3)} fill={ref('wake')}>
            <path d="M-220 236Q-81 278 96 261L108 279Q-49 290-220 245Z" />
            <path d="M-162 289Q-53 302 108 283L122 288Q-36 313-162 292Z" />
          </g>
          <use href={`#${id}-car`} className={css.lead} data-lit={lit(3)} />
          {/* This socket is registered to the near-side hover engine, not the page. */}
          <g transform="translate(426 320) rotate(-4)">
            {complete ? (
              <g className={css.ignition}>
                <ellipse rx="119" ry="101" fill={ref('halo')} />
                <ellipse rx="152" ry="9" fill={ref('halo')} />
                <ellipse rx="32" ry="53" fill="#613849" stroke="#ffe0a1" strokeWidth="4" />
                <ellipse rx="25" ry="43" fill={ref('core')} />
                <ellipse rx="12" ry="28" fill="none" stroke="#fff5d4" strokeWidth="2.5" />
              </g>
            ) : (
              <g className={css.arrival} data-lit={lit(3)}>
                <ellipse rx="25" ry="43" fill="#080f2b" stroke="#88e8ff" strokeWidth="3" />
                <ellipse
                  rx="19"
                  ry="34"
                  fill="none"
                  stroke="#417ea9"
                  strokeWidth="1.5"
                  strokeDasharray="4 7"
                />
              </g>
            )}
          </g>
        </g>
      </g>
    </svg>
  );
}
