import { useId } from 'react';
import styles from './Asterism.module.css';

type Point = [number, number];
type Curve = [Point, Point, Point, Point];

const mix = (a: Point, b: Point, t: number): Point => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
];
const xy = ([x, y]: Point) => `${+x.toFixed(2)},${+y.toFixed(2)}`;
const curve = ([a, b, c, d]: Curve) => `M${xy(a)}C${xy(b)} ${xy(c)} ${xy(d)}`;
const sample = (n: number, draw: (t: number, i: number) => string) =>
  Array.from({ length: n + 1 }, (_, i) => draw(i / n, i)).join('');

function onCurve([a, b, c, d]: Curve, t: number): Point {
  const ab = mix(a, b, t);
  const bc = mix(b, c, t);
  const cd = mix(c, d, t);
  return mix(mix(ab, bc, t), mix(bc, cd, t), t);
}

// Each sail is a loft of curved threads, with a different windward edge,
// leeward edge and twist. The foot and seams follow the same cloth surface.
function loft(
  head: Point,
  left: [Point, Point, Point],
  right: [Point, Point, Point],
  twist: [Point, Point, Point],
  count: number
) {
  function thread(u: number): Curve {
    function pole(i: 0 | 1 | 2): Point {
      const [x, y] = mix(left[i], right[i], u);
      const bend = Math.sin(Math.PI * u) * (1 + 0.29 * Math.sin(2 * Math.PI * u));
      return [x + twist[i][0] * bend, y + twist[i][1] * bend];
    }
    return [head, pole(0), pole(1), pole(2)];
  }
  const across = (v: number, start = 0, end = 1, n = 20) =>
    sample(n, (t, i) => `${i ? 'L' : 'M'}${xy(onCurve(thread(start + (end - start) * t), v))}`);
  const gore = (u: number, v: number) => {
    const [, b, c] = thread(v);
    return `${curve(thread(u))}${across(1, u, v, 12).replace('M', 'L')}C${xy(c)} ${xy(b)} ${xy(head)}Z`;
  };
  return {
    outline: gore(0, 1),
    fibers: sample(count, (u) => curve(thread(u))),
    paired: sample(7, (u) => curve(thread(0.06 + u * 0.86))),
    seams: [0.34, 0.61, 0.84, 0.974].map((v) => across(v)).join(''),
    stitches: [0.615, 0.845].map((v) => across(v)).join(''),
    shadows: gore(0.04, 0.18) + gore(0.59, 0.83),
    light: gore(0.3, 0.42) + gore(0.91, 0.96),
    hem: across(0.986) + across(1),
  };
}

const main = loft(
  [459, 125],
  [
    [398, 258],
    [271, 382],
    [150, 425],
  ],
  [
    [442, 249],
    [366, 382],
    [391, 469],
  ],
  [
    [-31, -15],
    [-72, -61],
    [-26, -48],
  ],
  48
);
const staysail = loft(
  [473, 177],
  [
    [473, 262],
    [425, 410],
    [411, 461],
  ],
  [
    [504, 252],
    [555, 330],
    [617, 378],
  ],
  [
    [24, 3],
    [40, -41],
    [23, -25],
  ],
  36
);
const jib = loft(
  [548, 211],
  [
    [551, 270],
    [583, 328],
    [606, 361],
  ],
  [
    [600, 268],
    [657, 317],
    [706, 345],
  ],
  [
    [10, -5],
    [19, -20],
    [3, -18],
  ],
  23
);
const mizzen = loft(
  [261, 223],
  [
    [216, 295],
    [143, 384],
    [89, 419],
  ],
  [
    [267, 281],
    [228, 362],
    [218, 443],
  ],
  [
    [-23, -11],
    [-28, -45],
    [-5, -23],
  ],
  30
);

function Sail({ cloth, id, added = false }: { cloth: typeof main; id: string; added?: boolean }) {
  return (
    <g className={added ? styles.unfurl : undefined} strokeLinejoin="round">
      <g className={added ? styles.weave : undefined}>
        <path d={cloth.outline} fill={`url(#${id}-silk)`} />
        <path d={cloth.shadows} fill="#071642" opacity=".48" />
        <path d={cloth.light} fill="#75a3ff" opacity=".16" />
        <path d={cloth.fibers} fill="none" stroke="#90b5ff" strokeWidth=".66" opacity=".67" />
        <path d={cloth.paired} fill="none" stroke="#bbdfff" strokeWidth="1.15" opacity=".8" />
        <path d={cloth.seams} fill="none" stroke="#92bbff" strokeWidth=".64" opacity=".48" />
        <path
          d={cloth.stitches}
          fill="none"
          stroke="#aacdff"
          strokeWidth=".76"
          strokeDasharray=".6 3.2"
          opacity=".62"
        />
        <path d={cloth.hem} fill="none" stroke="#a1c6ff" strokeWidth=".81" />
      </g>
      <path
        className={added ? styles.trace : undefined}
        d={cloth.outline}
        pathLength="1"
        fill="none"
        stroke="#a5cbff"
        strokeWidth="1.3"
      />
    </g>
  );
}

// The far gunwale, near gunwale and keel are distinct rails in perspective.
// Interpolate between them for the engraved strakes and transverse frames.
const rails: [Curve, Curve][] = [
  [
    [
      [78, 437],
      [149, 458],
      [269, 482],
      [333, 479],
    ],
    [
      [333, 479],
      [459, 480],
      [630, 436],
      [733, 383],
    ],
  ],
  [
    [
      [96, 456],
      [166, 487],
      [251, 512],
      [333, 510],
    ],
    [
      [333, 510],
      [470, 514],
      [629, 447],
      [733, 383],
    ],
  ],
  [
    [
      [96, 456],
      [160, 527],
      [258, 606],
      [333, 600],
    ],
    [
      [333, 600],
      [465, 599],
      [640, 476],
      [733, 383],
    ],
  ],
];
function rail(which: number, u: number) {
  return u < 0.44
    ? onCurve(rails[which][0], u / 0.44)
    : onCurve(rails[which][1], (u - 0.44) / 0.56);
}
function hullAt(u: number, v: number): Point {
  const [x, y] = mix(rail(1, u), rail(2, u), v);
  const bulge = Math.sin(Math.PI * u) * Math.sin(Math.PI * v);
  return [x + 19 * bulge, y + 9 * bulge];
}
const strake = (v: number) => sample(44, (u, i) => `${i ? 'L' : 'M'}${xy(hullAt(u, v))}`);
const frame = (u: number) =>
  `M${xy(rail(0, u))}Q${xy(mix(rail(0, u), rail(1, u), 0.7))} ${xy(rail(1, u))}` +
  sample(12, (v) => `L${xy(hullAt(u, v))}`);
const hull = {
  shell: strake(0) + sample(44, (u) => `L${xy(hullAt(1 - u, 1))}`) + 'Z',
  deck:
    sample(44, (u, i) => `${i ? 'L' : 'M'}${xy(rail(0, u))}`) +
    sample(44, (u) => `L${xy(rail(1, 1 - u))}`) +
    'Z',
  strakes: sample(18, (v) => strake(v)),
  frames: sample(30, (u) => frame(u)),
  heavyFrames: sample(9, (u) => frame(u)),
  planks: sample(6, (v) =>
    sample(36, (u, i) => `${i ? 'L' : 'M'}${xy(mix(rail(0, u), rail(1, u), v))}`)
  ),
};

function Hull({ id }: { id: string }) {
  return (
    <g strokeLinejoin="round">
      <path d={hull.shell} fill={`url(#${id}-hull)`} stroke="#8eb9fa" strokeWidth="1.4" />
      <path d={hull.deck} fill="#18376d" stroke="#9cbfff" strokeWidth="1.25" />
      <g fill="none">
        <path d={hull.planks} stroke="#8cb7ff" strokeWidth=".5" opacity=".76" />
        <path d={hull.strakes} stroke="#729efe" strokeWidth=".77" opacity=".76" />
        <path d={hull.frames} stroke="#83a9f6" strokeWidth=".7" opacity=".79" />
        <path d={hull.heavyFrames} stroke="#b6d6ff" strokeWidth="1.1" opacity=".79" />
        <path d={strake(0.032) + strake(0.12) + strake(0.91)} stroke="#b3d5ff" strokeWidth="1" />
        <path d={strake(0.16)} stroke="#b4d7ff" strokeWidth="2" strokeDasharray=".6 6" />
        <path d="M75 433 Q218 505 331 498 Q537 498 733 383" stroke="#d1e6ff" strokeWidth="1.2" />
      </g>
    </g>
  );
}

function Join({ x, y, size = 4 }: { x: number; y: number; size?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      <circle r="1.55" fill="#709bff" opacity=".15" />
      <path d="M0-1.6 .24-.32 1.15 0 .24.23 0 1.42-.24.23-1.15 0-.24-.32Z" fill="#e1efff" />
      <circle r=".3" fill="white" />
    </g>
  );
}

// Interrupted arcs and engraved graduations evoke a plate from a celestial atlas.
function Projection() {
  const graduations = (from: number, to: number, n: number) =>
    sample(n, (u, i) => {
      const a = ((from + (to - from) * u) * Math.PI) / 180;
      const r = i % 5 === 0 ? 287 : 282;
      return `M${xy([397 + 278 * Math.cos(a), 352 + 278 * Math.sin(a)])}L${xy([397 + r * Math.cos(a), 352 + r * Math.sin(a)])}`;
    });
  return (
    <g fill="none" stroke="#7295e0" strokeWidth=".8" opacity=".36">
      <path d="M123 394A278 278 0 0 1 373 75 M515 100A278 278 0 0 1 675 350 M605 537A278 278 0 0 1 367 628" />
      <path d={graduations(-155, -95, 30) + graduations(-57, -1, 28) + graduations(44, 94, 25)} />
      <path
        d="M89 530Q353 765 716 447 M154 563Q396 716 666 499 M203 199Q431 14 656 285"
        opacity=".55"
      />
      <path
        d="M65 513Q310 586 742 321 M132 307Q285 192 610 136 M270 626Q555 580 703 425"
        strokeDasharray="2 7"
        opacity=".85"
      />
      <path d="m125 310 10-5m-8-3 5 10m554-30 9 2m-5-6-2 10m-487 288 10 5m-3-7-5 10" />
    </g>
  );
}

function Beacon({ id, complete }: { id: string; complete: boolean }) {
  return (
    <g transform="translate(465 155)">
      {complete ? (
        <g className={styles.ignite}>
          <circle r="82" fill={`url(#${id}-fire)`} />
          <g fill="none" stroke="#ffd484">
            <path
              d="M-25 12A28 28 0 0 1 5-27 M25-11A28 28 0 0 1-3 28"
              strokeWidth=".8"
              opacity=".67"
            />
            <path
              d="M-37 0H37 M0-43V40 M-23-23 23 23M-20 20 24-24"
              strokeWidth=".75"
              opacity=".76"
            />
          </g>
          <path
            d="M0-34 4-7 14-14 8-4 30 0 7 4 14 14 4 8 0 34-4 8-14 14-8 4-30 0-7-4-14-14-4-8Z"
            fill="#ffb237"
          />
          <path d="M0-24 3-4 19 0 4 3 0 24-3 4-18 0-4-3Z" fill="#ffebae" />
          <path d="M0-9 5 0 0 9-5 0Z" fill="#fffbed" />
        </g>
      ) : (
        <g fill="none">
          <circle r="29" fill={`url(#${id}-halo)`} />
          <circle r="10.5" stroke="#d9edff" strokeWidth="2.1" />
          <circle r="16" stroke="#a8caff" strokeWidth=".8" strokeDasharray="19 6" />
          <path d="M0-24V-15 M0 15V24 M-24 0H-15 M15 0H24" stroke="#b8d7ff" strokeWidth="1" />
        </g>
      )}
    </g>
  );
}

export default function Asterism({ step, complete }: { step: number; complete: boolean }) {
  const id = `asterism-${useId().replace(/:/g, '')}`;
  const stage = complete ? 3 : step;
  return (
    <svg
      viewBox="0 0 800 720"
      width="100%"
      height="100%"
      aria-hidden="true"
      focusable="false"
      className={styles.plate}
    >
      <defs>
        <linearGradient id={`${id}-silk`} x1="0%" y1="84%" x2="95%" y2="12%">
          <stop stopColor="#526ed6" stopOpacity=".84" />
          <stop offset=".23" stopColor="#6588ec" stopOpacity=".77" />
          <stop offset=".48" stopColor="#244aaa" stopOpacity=".94" />
          <stop offset=".72" stopColor="#142e71" stopOpacity=".88" />
          <stop offset="1" stopColor="#6899ff" />
        </linearGradient>
        <linearGradient id={`${id}-hull`} x1="0%" y1="0%" x2="45%" y2="100%">
          <stop stopColor="#506fbe" />
          <stop offset=".38" stopColor="#1c397c" />
          <stop offset=".67" stopColor="#102957" />
          <stop offset="1" stopColor="#2f4988" />
        </linearGradient>
        <radialGradient id={`${id}-halo`}>
          <stop offset=".28" stopColor="#9cc8ff" stopOpacity="0" />
          <stop offset=".4" stopColor="#8bb4ff" stopOpacity=".28" />
          <stop offset="1" stopColor="#608fff" stopOpacity="0" />
        </radialGradient>
        {complete && (
          <radialGradient id={`${id}-fire`}>
            <stop stopColor="#fff6be" stopOpacity=".96" />
            <stop offset=".15" stopColor="#ffc047" stopOpacity=".72" />
            <stop offset=".47" stopColor="#ff9b28" stopOpacity=".2" />
            <stop offset="1" stopColor="#ff9a22" stopOpacity="0" />
          </radialGradient>
        )}
      </defs>
      <Projection />
      {/* Running rigging, set behind the cloth. The mast breaks at the beacon. */}
      <g fill="none" stroke="#8daff4" strokeWidth="1">
        <path
          d="M78 437 261 223 392 480 M261 223 208 466 M91 440 459 125 M78 437Q257 336 459 125 M478 90 548 211 733 383 M548 211 523 451 M478 90Q588 243 728 383"
          opacity=".53"
        />
        <path d="M93 442Q276 409 458 134 M473 172Q617 297 733 383 M550 221 529 452" opacity=".33" />
        <path d="M478 90 468 140 M462 172 390 486" stroke="#a5cbff" strokeWidth="2" />
        <path d="M479 94 470 141 M464 173 398 487" stroke="#5d87e3" strokeWidth="1.1" />
        <path
          d="M478 90Q462 100 431 100Q442 102 448 107Q462 103 477 98Z"
          fill="#345db2"
          stroke="#aacdff"
          strokeWidth=".8"
        />
      </g>
      {stage >= 3 && <Sail cloth={mizzen} id={id} added />}
      {stage >= 2 && <Sail cloth={jib} id={id} added />}
      <Sail cloth={main} id={id} />
      {stage >= 1 && <Sail cloth={staysail} id={id} added />}
      <g fill="none" stroke="#b6d4ff" strokeWidth="1.05" opacity=".8">
        <path d="m78 437 72-12 57 42 m184 2 2 18 M150 425Q281 456 391 469L462 171 M411 461 392 487 617 378 733 383" />
        <path d="M390 486 339 498 M394 487 427 479 M99 456 118 440 M733 383 688 428" />
      </g>
      <Hull id={id} />
      <g fill="none" stroke="#94b7fc">
        <path
          d="M71 431 96 456 M733 383Q612 523 438 584 M332 600Q424 620 578 503"
          strokeWidth="1.4"
        />
        <path d="M76 440Q175 544 307 591 M84 447Q179 549 294 589" strokeWidth=".7" opacity=".72" />
      </g>
      <Join x={78} y={437} size={5} />
      <Join x={150} y={425} size={4.7} />
      <Join x={261} y={223} size={3.5} />
      <Join x={478} y={90} size={3.6} />
      <Join x={391} y={469} size={4.2} />
      <Join x={333} y={510} size={3.2} />
      <Join x={333} y={600} size={4.8} />
      <Join x={548} y={211} size={3.4} />
      <Join x={733} y={383} size={6} />
      {stage >= 1 && <Join x={617} y={378} size={4.7} />}
      {stage >= 2 && <Join x={706} y={345} size={4} />}
      {stage >= 3 && <Join x={89} y={419} size={3.8} />}
      <Beacon id={id} complete={complete} />
    </svg>
  );
}
