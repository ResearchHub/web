import { useId } from 'react';
import css from './NeonSkyway.module.css';

// Trace the two rails in the painting; the first example switches them on.
const rails =
  'M70 1010Q187 955 331 909C490 856 532 817 475 786S426 739 489 725S630 696 584 677S439 650 551 631 ' +
  'M170 1009Q243 949 365 912C514 856 550 817 495 784S452 741 510 723S644 694 598 674S468 650 569 631';

const west = 'M166 466C242 340 333 272 450 250';
const crest = 'M450 250Q500 240 551 240';
const east = 'M551 240C673 240 771 281 843 347';

function Span({ d, lit }: { d: string; lit: boolean }) {
  return (
    <g className={css.arrival} data-lit={lit} fill="none">
      <path d={d} stroke="#143459" strokeWidth="13" />
      <path d={d} stroke="#59c6ff" strokeWidth="4" />
      <path d={d} transform="translate(0 7)" stroke="#92bbff" strokeWidth="1.5" />
    </g>
  );
}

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
        {complete && (
          <radialGradient id={`${id}-halo`}>
            <stop stopColor="#ffe7a5" stopOpacity=".78" />
            <stop offset=".5" stopColor="#ffc268" stopOpacity=".26" />
            <stop offset="1" stopColor="#ffae49" stopOpacity="0" />
          </radialGradient>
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

      <Span d={west} lit={lit(2)} />
      <Span d={east} lit={lit(3)} />
      <g className={css.arrival} data-lit={lit(3)} fill="none">
        {complete ? (
          <g className={css.ignition}>
            <ellipse
              cx="500"
              cy="246"
              rx="131"
              ry="53"
              transform="rotate(-6 500 246)"
              fill={ref('halo')}
            />
            <path d={crest} stroke="#d58d41" strokeWidth="15" />
            <path d={crest} stroke="#fff1bc" strokeWidth="5" />
            <path d={crest} transform="translate(0 7)" stroke="#ffd785" strokeWidth="2" />
          </g>
        ) : (
          <path d={crest} stroke="#bce9ff" strokeWidth="2" strokeDasharray="4 8" />
        )}
      </g>

      <g className={css.traffic}>
        <g className={css.cruiser}>
          <use href={`#${id}-car`} transform="translate(640 412) scale(-.055 .055)" />
        </g>
        <g className={css.hover}>
          <use href={`#${id}-car`} transform="translate(348 365) scale(.096)" />
        </g>
      </g>
    </svg>
  );
}
