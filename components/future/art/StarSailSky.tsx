import css from './StarSailSky.module.css';

// Two distant star charts frame the ship. Only the light changes; no particles move.
function Beacon({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className={css.beacon} fill="#d9e8ff">
        <circle r="8" opacity=".055" />
        <circle r="4" opacity=".13" />
        <path d="M0-6.5 1-1 5 0 1 1 0 6.5-1 1-5 0-1-1Z" />
      </g>
    </g>
  );
}

export default function StarSailSky() {
  return (
    <>
      <svg className={css.north} viewBox="0 0 180 92" fill="none" aria-hidden="true">
        <path className={css.thread} d="m9 64 37-41 39 15 31-22 49 15" />
        <g fill="#a9c7ff">
          <circle cx="9" cy="64" r="1.5" />
          <circle cx="85" cy="38" r="1.7" />
          <circle cx="116" cy="16" r="1.5" />
        </g>
        <Beacon x={46} y={23} />
        <Beacon x={165} y={31} />
      </svg>
      <svg className={css.west} viewBox="0 0 140 92" fill="none" aria-hidden="true">
        <path className={css.thread} d="m12 49 39-29 30 48 36-19-9-33" />
        <g fill="#a9c7ff">
          <circle cx="12" cy="49" r="1.25" />
          <circle cx="51" cy="20" r="1.75" />
          <circle cx="117" cy="49" r="1.5" />
          <circle cx="108" cy="16" r="1.25" />
        </g>
        <Beacon x={81} y={68} />
      </svg>
    </>
  );
}
