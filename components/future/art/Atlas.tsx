'use client';

import { contours } from 'd3-contour';
import { useId } from 'react';
import styles from './Atlas.module.css';

type Point = [number, number];
type Plate = { stage: number; shores: string[] };

// Drawn as separate survey plates: two continental margins, the polar spine,
// three successive surveys, and the still-missing cap of the archipelago.
const plates: Plate[] = [
  {
    stage: 0,
    shores: [
      `103,72 357,66 369,104 355,124 329,127 343,140 324,151 296,145 285,159
       266,157 279,172 261,180 243,178 248,193 226,204 247,202 254,212
       273,215 287,205 306,211 303,220 277,229 282,239 259,245 266,255
       255,269 275,266 284,277 310,271 326,285 312,293 293,294 284,309
       268,315 263,330 241,336 247,349 225,361 226,375 209,392 205,378
       213,356 202,363 191,384 177,383 174,404 158,414 164,427 146,444
       126,478 105,453`,
      '299,155 312,153 322,160 314,166 301,164',
      '237,380 249,370 248,385 240,395 232,395',
      '266,340 278,332 286,334 279,344 268,349',
    ],
  },
  {
    stage: 0,
    shores: [
      `210,650 222,592 248,575 258,579 290,552 309,555 304,542 322,525
       337,523 342,508 364,496 374,481 389,479 379,495 376,511 390,500
       397,509 387,528 409,518 409,499 419,493 424,465 441,449 442,464
       435,483 446,483 460,457 476,447 481,429 506,425 504,407 517,392
       528,396 532,381 550,379 553,362 569,359 562,381 577,369 588,367
       590,351 608,338 614,317 627,319 639,302 653,299 658,274 694,271
       705,643`,
      '456,427 466,404 481,392 485,402 477,415 468,428',
      '507,376 518,360 526,359 521,369',
      '352,474 358,465 366,465 365,473 354,480',
    ],
  },
  {
    stage: 0,
    shores: [
      `325,346 337,325 352,317 349,299 369,281 384,282 391,261 405,250
       423,251 416,268 437,262 446,272 438,289 449,300 432,312 431,330
       413,341 400,337 391,354 379,355 376,374 357,392 349,387 352,365
       340,358 333,366`,
      '448,251 460,239 471,240 467,253 456,263 446,263',
      '324,380 337,372 340,382 332,392 322,394',
    ],
  },
  {
    stage: 1,
    shores: [
      `286,195 300,178 320,177 333,160 352,159 353,146 372,131 388,132
       380,147 391,156 381,174 400,166 410,172 403,188 384,200 368,202
       361,217 341,219 344,231 326,246 316,239 321,218 310,215 301,222
       293,213 303,201`,
      '362,234 372,216 387,209 398,211 391,223 376,232 369,242',
      '397,145 409,133 419,131 418,143 407,153',
    ],
  },
  {
    stage: 2,
    shores: [
      `191,493 205,475 220,470 219,452 235,433 253,432 257,415 277,402
       281,388 298,376 309,379 306,397 295,412 304,415 321,400 334,404
       326,421 310,437 288,442 286,455 268,466 260,483 242,491 235,507
       221,506 224,493 213,490 202,504`,
      '290,473 302,450 318,444 324,448 315,461 302,475',
      '186,521 196,506 206,505 205,518 194,529',
    ],
  },
  {
    stage: 3,
    shores: [
      `505,295 512,273 527,262 527,250 541,240 549,221 563,212 576,212
       582,192 595,185 601,205 614,206 620,218 609,233 616,246 600,260
       582,260 577,277 566,286 558,281 555,297 540,306 530,302 514,315`,
      '481,322 490,301 500,297 504,306 495,321 484,328',
      '618,261 627,245 637,242 641,251 633,262',
    ],
  },
  {
    stage: 4,
    shores: [
      `431,171 447,156 454,137 471,134 478,118 496,108 511,111 511,124
       527,119 542,132 537,145 551,153 543,165 524,168 517,180 503,177
       499,194 483,211 470,216 469,200 477,185 465,178 452,185 443,180`,
      '512,203 522,186 537,180 538,191 527,202 516,208',
    ],
  },
];

const format = (v: number) => Math.round(v * 10) / 10;
const point = (x: number, y: number) => `${format(x)},${format(y)}`;
const parse = (s: string) =>
  s
    .trim()
    .split(/\s+/)
    .map((p) => p.split(',').map(Number) as Point);

// Derive the isobaths, shore, relief lines and tiny downhill burin cuts from
// the same elevation field, so the marks describe terrain rather than noise.
const levels = [-17, -10, -5, 0, 4, 9, 15, 23, 33, 45, 59];
const shore = levels.indexOf(0);
const spacing = 4;

// Scan-convert the hand-drawn coastlines and propagate their distances in two
// linear sweeps. No per-pixel search over all the segments of a continent.
function depthField(rings: Point[][], left: number, top: number, cols: number, rows: number) {
  const depths = new Float32Array(rows * cols).fill(1000);
  const inside = new Uint8Array(rows * cols);
  for (const ring of rings) {
    const crossings: number[][] = Array.from({ length: rows }, () => []);
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const x = (ring[j][0] - left) / spacing - 0.5;
      const y = (ring[j][1] - top) / spacing - 0.5;
      const dx = (ring[i][0] - ring[j][0]) / spacing;
      const dy = (ring[i][1] - ring[j][1]) / spacing;
      for (let row = Math.ceil(Math.min(y, y + dy)); row < Math.max(y, y + dy); row++) {
        crossings[row].push(x + ((row - y) * dx) / dy);
      }
      const steps = Math.ceil(Math.hypot(dx, dy) * 2);
      for (let t = 0; t <= steps; t++) {
        const px = x + (dx * t) / steps;
        const py = y + (dy * t) / steps;
        const ix = Math.floor(px);
        const iy = Math.floor(py);
        for (let yy = iy; yy <= iy + 1; yy++) {
          for (let xx = ix; xx <= ix + 1; xx++) {
            const k = yy * cols + xx;
            depths[k] = Math.min(depths[k], Math.hypot(px - xx, py - yy) * spacing);
          }
        }
      }
    }
    crossings.forEach((xs, row) => {
      xs.sort((a, b) => a - b);
      for (let i = 1; i < xs.length; i += 2) {
        inside.fill(1, row * cols + Math.ceil(xs[i - 1]), row * cols + Math.ceil(xs[i]));
      }
    });
  }
  const diagonal = spacing * Math.SQRT2;
  for (const direction of [1, -1]) {
    for (let y = direction > 0 ? 1 : rows - 2; y > 0 && y < rows - 1; y += direction) {
      for (let x = direction > 0 ? 1 : cols - 2; x > 0 && x < cols - 1; x += direction) {
        const k = y * cols + x;
        const prev = k - cols * direction;
        depths[k] = Math.min(
          depths[k],
          depths[k - direction] + spacing,
          depths[prev] + spacing,
          depths[prev - 1] + diagonal,
          depths[prev + 1] + diagonal
        );
      }
    }
  }
  for (let i = 0; i < depths.length; i++) if (!inside[i]) depths[i] = -depths[i];
  return depths;
}

function engrave(plate: Plate) {
  const rings = plate.shores.map(parse);
  const vertices = rings.flat();
  const xs = vertices.map(([x]) => x);
  const ys = vertices.map(([, y]) => y);
  const left = Math.min(...xs) - 30;
  const top = Math.min(...ys) - 30;
  const cols = Math.ceil((Math.max(...xs) + 32 - left) / spacing);
  const rows = Math.ceil((Math.max(...ys) + 32 - top) / spacing);
  const depths = depthField(rings, left, top, cols, rows);
  const heights: number[] = [];

  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const x = left + (i + 0.5) * spacing;
      const y = top + (j + 0.5) * spacing;
      const e = depths[j * cols + i];
      const folds = Math.sin(x / 8 + Math.cos(y / 14)) + 0.65 * Math.cos((x + y) / 5.1);
      const highlands = Math.min(1, Math.max(0, e / 18));
      heights.push(
        e +
          2.3 * folds +
          1.15 * Math.sin(x * 0.59 - y * 0.45) +
          highlands * (11 * Math.sin(x / 17 + y / 22) + 4.5 * folds)
      );
    }
  }

  const paths = contours()
    .size([cols, rows])
    .thresholds(levels)(heights)
    .map(({ coordinates }) =>
      coordinates
        .flat()
        .map((ring) => {
          const pts: string[] = [];
          let prev = ring[0];
          for (let i = 0; i < ring.length - 1; i++) {
            const [x, y] = ring[i];
            const [nx, ny] = ring[i + 1];
            // Drop almost-collinear intermediate grid crossings.
            if (i && Math.abs((x - prev[0]) * (ny - y) - (y - prev[1]) * (nx - x)) < 0.14) continue;
            pts.push(`${Math.round(left + x * spacing)},${Math.round(top + y * spacing)}`);
            prev = ring[i];
          }
          return pts.length > 2 ? `M${pts.join(' ')}Z` : '';
        })
        .join('')
    );
  const cuts: string[] = [];
  for (let j = 2; j < rows - 2; j += 2) {
    for (let i = 2 + (j % 4) / 2; i < cols - 2; i += 2) {
      const k = j * cols + i;
      if (heights[k] < 2) continue;
      const dx = heights[k + 1] - heights[k - 1];
      const dy = heights[k + cols] - heights[k - cols];
      const slope = Math.hypot(dx, dy);
      if (slope < 4 || dx - dy < -4) continue;
      const x = left + (i + 0.5 + 0.33 * Math.sin(i + j)) * spacing;
      const y = top + (j + 0.5 + 0.37 * Math.cos(i - j)) * spacing;
      const length = Math.min(6.6, slope * 0.43) / slope;
      cuts.push(`M${point(x, y)}l${point(dx * length, dy * length)}`);
    }
  }
  return { paths, cuts: cuts.join(''), stage: plate.stage };
}

type Engraving = ReturnType<typeof engrave>;
let engravings: Engraving[] | undefined;
const survey = () => (engravings ??= plates.map(engrave));

const cx = 400;
const cy = 354;
const radius = 265;
const radians = Math.PI / 180;
const polar = (r: number, a: number) =>
  point(cx + r * Math.sin(a * radians), cy - r * Math.cos(a * radians));

// Orthographic graticule viewed from 68° north. Break the arcs at the horizon
// rather than showing the meridians of the far hemisphere through the paper.
function project(lat: number, lon: number) {
  const a = lat * radians;
  const b = lon * radians;
  const tilt = 68 * radians;
  const x = Math.cos(a) * Math.sin(b);
  const y = Math.cos(tilt) * Math.sin(a) - Math.sin(tilt) * Math.cos(a) * Math.cos(b);
  return {
    p: point(cx + radius * (x * 0.985 + y * 0.174), cy + radius * (x * 0.174 - y * 0.985)),
    visible: Math.sin(tilt) * Math.sin(a) + Math.cos(tilt) * Math.cos(a) * Math.cos(b) >= 0,
  };
}

function gridLine(points: Point[]) {
  let penDown = false;
  return points
    .map(([lat, lon]) => {
      const { visible, p } = project(lat, lon);
      const mark = visible ? `${penDown ? 'L' : 'M'}${p}` : '';
      penDown = visible;
      return mark;
    })
    .join('');
}

const graticule = [
  ...Array.from({ length: 16 }, (_, i) =>
    gridLine(Array.from({ length: 46 }, (_, j): Point => [-90 + j * 4, i * 22.5]))
  ),
  ...Array.from({ length: 9 }, (_, i) =>
    gridLine(Array.from({ length: 73 }, (_, j): Point => [-12 + i * 12, j * 5]))
  ),
].join('');

const scaleMarks = Array.from(
  { length: 240 },
  (_, i) =>
    `M${polar(268.5, i * 1.5)}L${polar(i % 10 === 0 ? 278 : i % 2 === 0 ? 274.8 : 272, i * 1.5)}`
).join('');
const outerArc = (r: number, a: number, b: number) =>
  `M${polar(r, a)}A${r},${r} 0 ${b - a > 180 ? 1 : 0} 1 ${polar(r, b)}`;

function Land({
  plate,
  id,
  index,
  gold = false,
}: {
  plate: Engraving;
  id: string;
  index: number;
  gold?: boolean;
}) {
  const coastId = `${id}-coast-${index}`;
  const light = gold ? '#ffe4a0' : '#ade5f7';
  return (
    <g
      className={gold ? styles.discovery : plate.stage > 0 ? styles.survey : undefined}
      strokeLinejoin="round"
    >
      {plate.paths.slice(0, shore).map((d, i) => (
        <path
          key={i}
          d={d}
          fill={gold ? '#bc924c' : '#5aafcf'}
          fillOpacity={i ? 0.065 : 0.045}
          stroke={gold ? '#edbd6c' : '#79b9d1'}
          strokeWidth={i === 0 ? 0.65 : 0.85}
          strokeOpacity={gold ? 0.65 : 0.33 + i * 0.11}
        />
      ))}
      <use
        href={`#${coastId}`}
        fill={gold ? `url(#${id}-amber)` : `url(#${id}-land)`}
        stroke="#041729"
        strokeWidth="3.8"
      />
      <use href={`#${coastId}`} fill={`url(#${id}-grain)`} opacity={gold ? 0.37 : 0.62} />
      {plate.paths.slice(shore + 1).map((d, i) => (
        <path
          key={i}
          d={d}
          fill={gold ? '#ffe0a2' : '#a9dbeb'}
          fillOpacity={i % 2 === 0 ? 0.07 : 0.025}
          stroke={i % 2 === 0 ? light : gold ? '#694823' : '#132f4c'}
          strokeOpacity={i === 0 ? 0.78 : 0.63}
          strokeWidth={i === 0 ? 0.9 : 0.75}
        />
      ))}
      <path
        d={plate.cuts}
        fill="none"
        stroke={gold ? '#5d3d22' : '#092f50'}
        strokeWidth="1.25"
        opacity=".8"
      />
      <use href={`#${coastId}`} fill="none" stroke={light} strokeWidth={gold ? 2.4 : 1.75} />
    </g>
  );
}

function WindRose() {
  return (
    <g transform="translate(397 419) rotate(10)" fill="none" stroke="#92bbcf">
      <circle r="20" strokeWidth=".55" opacity=".66" />
      <circle r="15.7" strokeWidth=".8" opacity=".77" />
      {Array.from({ length: 8 }, (_, i) => {
        const length = i % 2 ? 14 : i === 0 ? 30 : 23;
        const width = i % 2 ? 2.3 : 3.7;
        return (
          <g key={i} transform={`rotate(${45 * i})`} strokeWidth=".7">
            <path d={`M0,0 ${-width},-5 0,${-length}Z`} fill="#85b5ca" />
            <path d={`M0,0 ${width},-5 0,${-length}Z`} fill="#122d42" />
          </g>
        );
      })}
      <circle r="2.4" fill="#badceb" />
    </g>
  );
}

export default function Atlas({ step, complete }: { step: number; complete: boolean }) {
  const id = `atlas-${useId().replace(/:/g, '')}`;
  const map = survey();
  const cap = map.length - 1;
  const coast = `#${id}-coast-${cap}`;
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="100%"
      height="100%"
      viewBox="0 0 800 720"
      aria-hidden="true"
      focusable="false"
      className={styles.atlas}
    >
      <defs>
        <clipPath id={`${id}-disc`}>
          <circle cx={cx} cy={cy} r={radius} />
        </clipPath>
        <radialGradient id={`${id}-ocean`} cx="42%" cy="37%" r="77%">
          <stop stopColor="#123956" />
          <stop offset=".57" stopColor="#0b2942" />
          <stop offset="1" stopColor="#05162a" />
        </radialGradient>
        <linearGradient
          id={`${id}-land`}
          gradientUnits="userSpaceOnUse"
          x1="180"
          y1="110"
          x2="592"
          y2="603"
        >
          <stop stopColor="#749fb7" />
          <stop offset=".31" stopColor="#4886aa" />
          <stop offset=".6" stopColor="#326b91" />
          <stop offset="1" stopColor="#285476" />
        </linearGradient>
        <linearGradient id={`${id}-amber`} x1="0" y1="0" x2=".8" y2="1">
          <stop stopColor="#fff0b0" />
          <stop offset=".46" stopColor="#e9b360" />
          <stop offset="1" stopColor="#ae712d" />
        </linearGradient>
        <radialGradient id={`${id}-gleam`}>
          <stop stopColor="#ffc165" stopOpacity=".5" />
          <stop offset=".5" stopColor="#efb95b" stopOpacity=".14" />
          <stop offset="1" stopColor="#efb95b" stopOpacity="0" />
        </radialGradient>
        <pattern
          id={`${id}-grain`}
          width="11"
          height="9"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(-29)"
        >
          <path
            d="M0 1h11M1 3.3h8m-9 3h6.5m2.8 0H11"
            stroke="#c8e8ed"
            opacity=".67"
            fill="none"
            strokeWidth=".7"
          />
          <path
            d="M0 2h11m-8 5.2h7.3"
            stroke="#12374d"
            opacity=".75"
            fill="none"
            strokeWidth=".75"
          />
        </pattern>
        <pattern
          id={`${id}-water`}
          width="53"
          height="36"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(-13)"
        >
          <path
            d="M1 8q6-.6 12 0m18 18q3.5-.5 8 0M18 18h2.5"
            fill="none"
            stroke="#91bfcf"
            strokeWidth=".75"
          />
        </pattern>
        {map.map((plate, i) => (
          <path key={i} id={`${id}-coast-${i}`} d={plate.paths[shore]} />
        ))}
      </defs>
      <g clipPath={`url(#${id}-disc)`}>
        <circle cx={cx} cy={cy} r={radius} fill={`url(#${id}-ocean)`} />
        <circle cx={cx} cy={cy} r={radius} fill={`url(#${id}-water)`} opacity=".22" />
        <path d={graticule} fill="none" stroke="#70a9c5" opacity=".59" strokeWidth=".9" />
        <g fill="none" stroke="#a1c8d3" opacity=".41" strokeWidth=".8">
          <path
            d="M130 481Q342 453 621 166M216 124Q465 367 668 391M175 288Q390 360 595 579"
            strokeDasharray="7 3 1 3"
          />
          <path d="M172 530Q376 421 610 468M282 112Q356 367 594 563" strokeDasharray="1 3.7" />
        </g>
        {map
          .slice(0, cap)
          .map((plate, i) =>
            complete || step >= plate.stage ? (
              <Land key={i} plate={plate} id={id} index={i} />
            ) : null
          )}
        <WindRose />
        {complete ? (
          <>
            <circle cx="496" cy="158" r="115" fill={`url(#${id}-gleam)`} />
            <Land plate={map[cap]} id={id} index={cap} gold />
            <circle
              className={styles.wave}
              cx="496"
              cy="158"
              r="68"
              fill="none"
              stroke="#ffe5ab"
              strokeWidth="1.6"
            />
          </>
        ) : (
          <g strokeLinejoin="round">
            <use href={coast} fill="#07182a" stroke="#5598b9" strokeWidth="8" strokeOpacity=".19" />
            <use href={coast} fill="#07182a" stroke="#81cced" strokeWidth="2.1" />
            <path
              d={map[cap].paths[shore + 1]}
              fill="none"
              stroke="#84bfd6"
              strokeWidth="1"
              strokeDasharray="1.5 4"
              opacity=".66"
            />
          </g>
        )}
      </g>
      <g fill="none">
        <circle cx={cx} cy={cy} r="265.4" stroke="#badddf" strokeWidth="1.35" />
        <circle cx={cx} cy={cy} r="268.2" stroke="#406c90" strokeWidth="1" />
        <path d={scaleMarks} stroke="#8eb9d1" strokeWidth=".95" />
        <circle cx={cx} cy={cy} r="276.7" stroke="#5286a6" strokeWidth=".95" />
        {[
          [-76, 7],
          [47, 134],
          [139, 227],
          [237, 276],
        ].map(([a, b]) => (
          <path key={a} d={outerArc(283.5, a, b)} stroke="#759cb4" opacity=".76" strokeWidth=".8" />
        ))}
        {[0, 90, 180, 270].map((angle) => (
          <g key={angle} transform={`rotate(${angle} ${cx} ${cy})`} stroke="#92bfd1">
            <path d="M394 73l6-5 6 5-6 2z" fill="#487795" strokeWidth=".8" />
            <path d="M400 65V55m-3 5h6" opacity=".76" strokeWidth=".9" />
          </g>
        ))}
      </g>
    </svg>
  );
}
