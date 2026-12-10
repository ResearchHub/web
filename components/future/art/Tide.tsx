import { useId } from 'react';
import styles from './Tide.module.css';

type Point = [number, number];
type Rail = Point[];
type Flow = [Rail, Rail];

// Each pair of cubic rails follows a different face of the same block:
// the rising back, the underside of the breaking lip, and the foreground swell.
const back: Flow = [
  [
    [65, 521],
    [151, 482],
    [173, 444],
    [204, 367],
    [246, 263],
    [265, 193],
    [338, 141],
    [391, 103],
    [442, 85],
    [493, 97],
    [567, 109],
    [626, 161],
    [640, 225],
    [650, 268],
    [637, 304],
    [618, 322],
  ],
  [
    [77, 551],
    [191, 535],
    [258, 484],
    [304, 400],
    [346, 323],
    [366, 275],
    [417, 238],
    [463, 205],
    [513, 195],
    [557, 216],
    [598, 237],
    [617, 266],
    [619, 292],
    [620, 307],
    [619, 315],
    [618, 322],
  ],
];
const barrel: Flow = [
  [
    [618, 322],
    [615, 287],
    [586, 258],
    [552, 247],
    [505, 231],
    [457, 253],
    [439, 298],
    [416, 358],
    [459, 413],
    [524, 431],
    [599, 452],
    [687, 417],
    [739, 372],
  ],
  [
    [618, 322],
    [641, 245],
    [582, 185],
    [524, 175],
    [428, 151],
    [330, 232],
    [313, 330],
    [290, 457],
    [389, 540],
    [514, 528],
    [621, 519],
    [705, 451],
    [739, 372],
  ],
];
const apron: Flow = [
  [
    [65, 552],
    [150, 525],
    [213, 465],
    [283, 456],
    [360, 444],
    [417, 483],
    [502, 484],
    [608, 486],
    [683, 436],
    [739, 372],
  ],
  [
    [65, 552],
    [158, 538],
    [230, 583],
    [314, 598],
    [403, 618],
    [477, 615],
    [550, 590],
    [648, 555],
    [713, 464],
    [739, 372],
  ],
];

const silhouette = `
  M65 521 C151 482 173 444 204 367 C246 263 265 193 338 141
  C391 103 442 85 493 97 C567 109 626 161 640 225 C650 268 637 304 618 322
  C615 287 586 258 552 247 C505 231 457 253 439 298
  C416 358 459 413 524 431 C599 452 687 417 739 372
  C713 464 648 555 550 590 C477 615 403 618 314 598
  C230 583 158 538 65 552 Q114 539 153 503 Q105 525 65 521Z`;

// A reserved gouge with a short chisel step, not a separate medallion.
const reserve = `M428 187 C452 163 482 146 504 145 Q519 145 532 151
  C505 158 494 169 477 185 Q458 202 432 211 Q444 197 450 182Z`;

function onRail(points: Rail, t: number): Point {
  const count = (points.length - 1) / 3;
  const at = Math.min(1, Math.max(0, t)) * count;
  const i = Math.min(count - 1, Math.floor(at));
  const u = at - i;
  const v = 1 - u;
  const [a, b, c, d] = points.slice(i * 3, i * 3 + 4);
  const axis = (k: number) =>
    v ** 3 * a[k] + 3 * v * v * u * b[k] + 3 * v * u * u * c[k] + u ** 3 * d[k];
  return [axis(0), axis(1)];
}

// A tapered gouge interpolates between the rails. All cuts are pulled once,
// at module load; animation only changes the registration of a finished plate.
function gouge(
  flow: Flow,
  start: number,
  end: number,
  center: number,
  breadth: number,
  bend = 0,
  crisp = false
) {
  const n = Math.max(8, Math.ceil((end - start) * (flow[0].length - 1) * 4));
  const edges = [[], []] as [string[], string[]];
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const t = start + (end - start) * u;
    const a = onRail(flow[0], t);
    const b = onRail(flow[1], t);
    const taper = Math.sin(Math.PI * u);
    const w = breadth * (crisp ? Math.min(1, u * 9, (1 - u) * 14) : taper * (1.14 - 0.3 * u));
    for (let side = 0; side < 2; side++) {
      const s = center + bend * taper + (side ? w : -w) / 2;
      edges[side].push(
        `${(a[0] + (b[0] - a[0]) * s).toFixed(1)} ${(a[1] + (b[1] - a[1]) * s).toFixed(1)}`
      );
    }
  }
  return `M${edges[0].join(' ')} ${edges[1].reverse().join(' ')}Z`;
}

// Large unbroken fields of ink. The three extra impressions register in
// separate places so that even the last pass changes the silhouette's reading.
const shoulder = gouge(back, 0.025, 0.91, 0.48, 0.76, 0.015);
const crest = gouge(back, 0.285, 1, 0.23, 0.47, -0.02, true);
const wall = gouge(barrel, 0, 0.999, 0.62, 0.76, -0.04, true);
const skirt = gouge(apron, 0, 0.995, 0.42, 0.83, -0.06);
const prints = [
  { d: gouge(back, 0.015, 0.73, 0.57, 0.45, 0.08), ink: 'lapis' },
  { d: gouge(apron, 0.065, 0.993, 0.52, 0.39, 0.025), ink: 'aqua' },
  { d: gouge(barrel, 0.004, 0.926, 0.19, 0.43, 0.015), ink: 'lip' },
];

function hash(seed: number) {
  const x = Math.imul(seed + 83, 2654435761);
  return ((x ^ (x >>> 15)) >>> 0) / 4294967296;
}

// Long knife cuts split and pick up again, fanning at the shoulder and
// gathering at the lip. Group compound paths by ink rather than by mark.
function veins(flow: Flow, count: number, seed: number, light: boolean) {
  let d = '';
  for (let i = 0; i < count; i++) {
    const r = (k: number) => hash(seed + i * 47 + k * 71);
    const s = (i + 0.25 + 0.35 * r(0)) / count;
    const from = 0.008 + 0.32 * r(1);
    const to = 0.68 + 0.315 * r(2);
    const split = from + (to - from) * (0.33 + 0.36 * r(3));
    const width = (light ? 0.007 : 0.012) + r(4) ** 2 * (light ? 0.023 : 0.032);
    const bend = (r(5) - 0.5) * 0.057;
    if (i % 3 === 0) {
      d += gouge(flow, from, to, s, width, bend);
    } else {
      d += gouge(flow, from, split, s, width * 1.15, bend);
      d += gouge(flow, split + 0.008 + 0.045 * r(6), to, s, width * 0.72, -bend / 2);
    }
  }
  return d;
}

const cuts = [
  [back, 21, 81],
  [barrel, 16, 23],
  [apron, 18, 106],
] as const;
const keyCuts = cuts.map(([flow, count, seed]) => veins(flow, count, seed, false)).join('');
const fineCuts = cuts
  .map(([flow, count, seed]) => veins(flow, count - 2, seed + 77, true))
  .join('');

// Dry ink and the grain of the plank: a small repeating tile of tiny,
// irregular scratches, wholly inside the print. No raster filters or particles.
const grain = Array.from({ length: 95 }, (_, i) => {
  const x = (97 * hash(i * 3)).toFixed(1);
  const y = (73 * hash(i * 3 + 1)).toFixed(1);
  const w = (0.4 + 4.7 * hash(i * 3 + 2) ** 2).toFixed(1);
  return `M${x} ${y}l${w} -.6 -.4 .9Z`;
}).join('');

export default function Tide({ step, complete }: { step: number; complete: boolean }) {
  const id = useId();
  const ref = (name: string) => `url(#${id}-${name})`;
  return (
    <svg viewBox="0 0 800 720" width="100%" height="100%" aria-hidden="true" focusable="false">
      <defs>
        <clipPath id={`${id}-block`}>
          <path clipRule="evenodd" d={silhouette + reserve} />
        </clipPath>
        <clipPath id={`${id}-reserve`}>
          <path d={reserve} />
        </clipPath>
        <linearGradient id={`${id}-sea`} x1="0.5" y1="0" x2="0.32" y2="1">
          <stop stopColor="#729bad" />
          <stop offset=".47" stopColor="#255777" />
          <stop offset=".85" stopColor="#214b72" />
          <stop offset="1" stopColor="#102d4c" />
        </linearGradient>
        <linearGradient id={`${id}-ice`} x1="0" y1=".88" x2=".82" y2=".1">
          <stop stopColor="#45899e" />
          <stop offset=".42" stopColor="#83c0c6" />
          <stop offset=".77" stopColor="#c5e1d7" />
          <stop offset="1" stopColor="#e4eee0" />
        </linearGradient>
        <linearGradient id={`${id}-lapis`} x1="0" y1="1" x2=".78" y2="0">
          <stop stopColor="#508ab5" />
          <stop offset=".4" stopColor="#487db8" />
          <stop offset=".76" stopColor="#649ccd" />
          <stop offset="1" stopColor="#86bbc9" />
        </linearGradient>
        <linearGradient id={`${id}-aqua`} x1="0" x2="1" y1="1" y2=".2">
          <stop stopColor="#30849c" />
          <stop offset=".43" stopColor="#71b9c5" />
          <stop offset="1" stopColor="#bee2d8" />
        </linearGradient>
        <linearGradient id={`${id}-lip`} x1=".7" y1="0" x2=".35" y2="1">
          <stop stopColor="#e0eade" />
          <stop offset=".31" stopColor="#c5dfd4" />
          <stop offset=".65" stopColor="#95cfd2" />
          <stop offset="1" stopColor="#4a95ad" />
        </linearGradient>
        <pattern id={`${id}-grain`} patternUnits="userSpaceOnUse" width="97" height="73">
          <path d={grain} fill="#d7f0e5" opacity=".34" />
          <path d={grain} transform="translate(48 -1) scale(.73 1)" fill="#092744" opacity=".35" />
        </pattern>
        <linearGradient id={`${id}-foil`} x1=".25" y1="0" x2=".75" y2="1">
          <stop stopColor="#c38b43" />
          <stop offset=".26" stopColor="#edbe6b" />
          <stop offset=".48" stopColor="#fff0b0" />
          <stop offset=".53" stopColor="#f9da8e" />
          <stop offset=".82" stopColor="#dea753" />
          <stop offset="1" stopColor="#b9823c" />
        </linearGradient>
        <radialGradient
          id={`${id}-reflected-light`}
          gradientUnits="userSpaceOnUse"
          cx="475"
          cy="158"
          r="189"
        >
          <stop stopColor="#ffe8a6" stopOpacity=".94" />
          <stop offset=".43" stopColor="#e9b766" stopOpacity=".77" />
          <stop offset=".8" stopColor="#e7c89b" stopOpacity=".22" />
          <stop offset="1" stopColor="#e7c89b" stopOpacity="0" />
        </radialGradient>
      </defs>
      <g clipPath={ref('block')}>
        <path d={silhouette} fill={ref('sea')} />
        <path d={shoulder} fill="#244f80" />
        <path d={wall} fill="#367d90" />
        <path d={skirt} fill="#275f80" />
        <path d={crest} fill={ref('ice')} />
        {/* Broad chisel facets on the cap have squared stops, unlike the long
            tapering cuts on the back. The lip is one unbroken fold of water. */}
        <path
          fill="#93b9bd"
          d="M296 202 Q369 114 451 108 Q421 119 407 132 L418 127
             Q376 151 341 184 L348 172 Q324 184 296 202Z
             M552 126 Q605 150 629 204 L620 194 Q628 211 630 223
             Q611 181 580 161 L586 161 Q575 144 552 126Z"
        />
        <path
          fill="#d8e6d9"
          d="M298 214 Q343 145 412 117 L401 126 Q426 112 460 106
             Q416 120 387 141 L394 132 Q345 158 298 214Z
             M481 108 Q530 109 568 142 L555 136 L569 150
             Q532 123 492 116 L501 115Z
             M603 177 Q645 221 634 274 Q634 233 616 210 L621 212Z"
        />
        {prints.map(({ d, ink }, i) =>
          complete || step > i ? (
            <path key={ink} d={d} fill={ref(ink)} className={styles.impression} />
          ) : null
        )}
        {complete && (
          <g className={styles.gild}>
            {/* The filled cut catches the light along the inked crest.
                Lay the wash beneath the carving so the grain remains visible. */}
            <path d={silhouette} fill={ref('reflected-light')} />
            <path d={crest} fill={ref('reflected-light')} />
          </g>
        )}
        <path d={keyCuts} fill="#092e50" opacity=".79" />
        <path d={fineCuts} fill="#d0ebe1" opacity=".78" />
        <path
          fill="#e1eddf"
          d="M118 506 Q180 473 212 397 Q179 478 118 506Z
             M216 409 Q250 295 283 248 Q253 302 216 409Z
             M342 162 Q382 125 416 117 Q389 128 370 143 L376 137Z
             M484 101 Q534 108 565 134 Q530 111 484 101Z
             M642 245 Q644 283 624 310 Q640 283 642 245Z
             M477 417 Q510 443 566 443 Q514 446 477 417Z
             M505 553 Q589 555 665 488 Q591 559 505 553Z"
        />
        <path d={silhouette} fill={ref('grain')} />
        {complete && (
          <path
            d="M462 186 C392 211 343 283 347 353 C353 447 448 512 546 494 Q643 479 715 410"
            fill="none"
            stroke="#ffdf92"
            strokeWidth="4"
            strokeLinecap="round"
            pathLength="100"
            className={styles.reflection}
          />
        )}
      </g>
      <path d={reserve} fill="none" stroke="#c5e5dd" strokeWidth="2.1" strokeLinejoin="round" />
      {complete && (
        <g clipPath={ref('reserve')} className={styles.gild}>
          <path d={reserve} fill={ref('foil')} stroke="#ffe6a0" strokeWidth="3" />
          <path
            d="M428 203 Q467 160 516 146 M440 205 Q480 159 523 152 M449 200 Q477 173 498 165
               M442 187 Q466 159 487 154 M459 195 Q483 173 509 163"
            fill="none"
            stroke="#ac783b"
            strokeWidth=".95"
            opacity=".7"
          />
          <path d={reserve} fill={ref('grain')} />
        </g>
      )}
    </svg>
  );
}
