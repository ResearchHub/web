import { useId } from 'react';
import css from './BlueHour.module.css';

// Coordinates follow the 1024px painting, so the lights and beacon stay registered
// to their architecture at every viewport size.
const districts = [
  {
    x: 218,
    y: 748,
    rx: 295,
    ry: 230,
    lights: 'M88 631Q146 611 239 637 M137 705Q177 669 405 660 M142 711Q166 735 224 769',
  },
  {
    x: 818,
    y: 677,
    rx: 285,
    ry: 255,
    lights:
      'M817 568Q851 548 896 566 M711 629Q751 615 793 625 M842 685Q921 659 983 676 M676 682Q744 659 800 673',
  },
  {
    x: 512,
    y: 565,
    rx: 215,
    ry: 450,
    lights:
      'M500 307L499 568L491 675 M514 296L516 671 M531 365L544 675 M475 449L465 673 M351 712Q469 674 638 710',
  },
] as const;

export default function BlueHour({ step, complete }: { step: number; complete: boolean }) {
  const id = `blue-hour-${useId()}`;
  const ref = (name: string) => `url(#${id}-${name})`;
  const lit = (index: number) => complete || step > index;

  return (
    <svg viewBox="0 116 1024 880" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id={`${id}-district`}>
          <stop offset=".54" stopColor="white" />
          <stop offset="1" stopColor="white" stopOpacity="0" />
        </radialGradient>
        <mask id={`${id}-lights`} maskUnits="userSpaceOnUse" x="0" y="0" width="1024" height="1024">
          <rect width="1024" height="1024" fill="#686868" />
          {districts.map(({ x, y, rx, ry }, i) => (
            <ellipse
              key={x}
              cx={x}
              cy={y}
              rx={rx}
              ry={ry}
              fill={ref('district')}
              className={css.district}
              data-lit={lit(i)}
            />
          ))}
        </mask>
        <radialGradient id={`${id}-air`}>
          <stop stopColor="#92dfff" stopOpacity=".33" />
          <stop offset="1" stopColor="#72bdff" stopOpacity="0" />
        </radialGradient>
        {complete && (
          <>
            <radialGradient id={`${id}-aureole`}>
              <stop stopColor="#fff1bc" stopOpacity=".85" />
              <stop offset=".27" stopColor="#ffcd75" stopOpacity=".46" />
              <stop offset=".6" stopColor="#ffac46" stopOpacity=".14" />
              <stop offset="1" stopColor="#ffa145" stopOpacity="0" />
            </radialGradient>
            <radialGradient id={`${id}-glass`} cx=".4" cy=".35" r=".75">
              <stop stopColor="#fff9d6" />
              <stop offset=".46" stopColor="#ffe7a0" />
              <stop offset=".8" stopColor="#ffc367" />
              <stop offset="1" stopColor="#c97b32" />
            </radialGradient>
            <linearGradient id={`${id}-spill`} x2="0" y2="1">
              <stop stopColor="#ffda91" stopOpacity=".92" />
              <stop offset="1" stopColor="#ffbd72" stopOpacity="0" />
            </linearGradient>
          </>
        )}
      </defs>

      <image href="/future-blue-hour.webp" width="1024" height="1024" mask={ref('lights')} />
      {districts.map(({ x, lights }, i) => (
        <g key={x} data-lit={lit(i)} className={css.district} fill="none" strokeLinecap="round">
          <path d={lights} stroke="#64beff" opacity=".23" strokeWidth="5" />
          <path d={lights} stroke="#c6ecff" strokeWidth="1.5" />
        </g>
      ))}

      {/* The cradle is part of the observatory. Only the visitor supplies the light. */}
      <g transform="translate(512 233)">
        {complete ? (
          <g className={css.ignition}>
            <circle r="149" fill={ref('aureole')} />
            <ellipse rx="190" ry="15" fill={ref('aureole')} opacity=".66" />
            <circle r="33" fill={ref('glass')} stroke="#fff1c3" strokeWidth="2" />
            <g fill="none" stroke="#b87735" strokeWidth="1.1" opacity=".63">
              <ellipse rx="15" ry="33" />
              <ellipse rx="29" ry="33" />
              <path d="M-32-7Q0 3 32-7 M-29 15Q0 23 29 15" />
            </g>
            <ellipse cy="37" rx="33" ry="3" fill="#ffe4a0" />
            <path
              d="M-48 54Q0 30 49 51 M-11 65L-14 189 M2 63L4 220 M13 69L18 163"
              fill="none"
              stroke={ref('spill')}
              strokeWidth="3"
            />
          </g>
        ) : (
          <g className={css.cradle} data-ready={step >= 3}>
            <circle r="68" fill={ref('air')} />
            <circle r="33" fill="#0b1c35" stroke="#b5e3ff" strokeWidth="2" />
            <path d="M-38 0a38 38 0 0 0 76 0" fill="none" stroke="#7ab5e4" strokeWidth="1.5" />
            <ellipse cy="37" rx="32" ry="2" fill="#aadfff" />
          </g>
        )}
      </g>
    </svg>
  );
}
