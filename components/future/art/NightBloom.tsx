import { useId } from 'react';
import styles from './NightBloom.module.css';

type Point = [number, number];
type Cubic = [Point, Point, Point, Point];
type Surface = {
  name: string;
  stage: number;
  base: Point;
  // Three rails from the calyx to the lip. The middle rail is the keel;
  // each rail gives its two Bézier handles and its point on the lip.
  rails: [[Point, Point, Point], [Point, Point, Point], [Point, Point, Point]];
  lip: [Point, Point, Point, Point];
  curl: string;
  light: 'porcelain' | 'ultramarine' | 'glacier' | 'reverse' | 'amber';
};

// Drawn in depth order. The side petals turn away at the lip; the shorter
// foreshortened petals in front roll back over the sides of the cup.
const surfaces: Surface[] = [
  {
    name: 'standard',
    stage: 0,
    base: [396, 394],
    rails: [
      [
        [326, 350],
        [232, 255],
        [239, 162],
      ],
      [
        [367, 316],
        [262, 205],
        [275, 81],
      ],
      [
        [401, 303],
        [400, 176],
        [339, 116],
      ],
    ],
    lip: [
      [240, 132],
      [273, 109],
      [297, 99],
      [316, 95],
    ],
    curl: 'M239 162C240 132 273 109 275 81C281 101 269 119 259 133C251 142 246 154 243 172Z',
    light: 'glacier',
  },
  {
    name: 'far-wing',
    stage: 1,
    base: [400, 392],
    rails: [
      [
        [398, 293],
        [456, 178],
        [491, 153],
      ],
      [
        [453, 314],
        [488, 193],
        [564, 111],
      ],
      [
        [472, 353],
        [606, 244],
        [605, 158],
      ],
    ],
    lip: [
      [522, 133],
      [547, 134],
      [576, 93],
      [604, 126],
    ],
    curl: 'M491 153C522 133 547 134 564 111C576 93 604 126 605 158C595 139 583 126 572 126C552 128 541 151 510 156C503 157 497 156 491 153Z',
    light: 'reverse',
  },
  {
    name: 'left-standard',
    stage: 0,
    base: [384, 419],
    rails: [
      [
        [287, 395],
        [173, 301],
        [145, 211],
      ],
      [
        [303, 366],
        [246, 228],
        [161, 168],
      ],
      [
        [348, 340],
        [319, 250],
        [254, 211],
      ],
    ],
    lip: [
      [139, 192],
      [151, 185],
      [183, 181],
      [226, 190],
    ],
    curl: 'M145 211C139 192 151 185 161 168C182 182 226 190 254 211C219 191 188 197 160 185C150 192 147 200 145 211Z',
    light: 'reverse',
  },
  {
    name: 'right-standard',
    stage: 0,
    base: [399, 429],
    rails: [
      [
        [418, 348],
        [519, 252],
        [593, 230],
      ],
      [
        [464, 354],
        [582, 286],
        [692, 201],
      ],
      [
        [483, 405],
        [662, 336],
        [682, 258],
      ],
    ],
    lip: [
      [619, 222],
      [663, 230],
      [696, 220],
      [690, 241],
    ],
    curl: 'M593 230C619 222 663 230 692 201C681 226 660 237 635 235C618 234 608 230 593 230Z',
    light: 'porcelain',
  },
  {
    name: 'crown',
    stage: 4,
    base: [400, 366],
    rails: [
      [
        [385, 302],
        [362, 215],
        [394, 171],
      ],
      [
        [405, 304],
        [400, 198],
        [451, 139],
      ],
      [
        [455, 302],
        [498, 225],
        [487, 173],
      ],
    ],
    lip: [
      [411, 150],
      [430, 155],
      [465, 126],
      [485, 153],
    ],
    curl: 'M394 171C411 150 430 155 451 139C465 126 485 153 487 173C473 150 466 146 454 148C434 151 412 168 394 171Z',
    light: 'amber',
  },
  {
    name: 'left-wing',
    stage: 2,
    base: [388, 429],
    rails: [
      [
        [290, 402],
        [178, 344],
        [116, 315],
      ],
      [
        [300, 385],
        [156, 335],
        [81, 249],
      ],
      [
        [332, 358],
        [267, 294],
        [187, 273],
      ],
    ],
    lip: [
      [98, 306],
      [97, 270],
      [115, 264],
      [143, 251],
    ],
    curl: 'M81 249C115 264 143 251 187 273C143 263 111 282 91 266Z',
    light: 'ultramarine',
  },
  {
    name: 'lower-left',
    stage: 0,
    base: [389, 463],
    rails: [
      [
        [304, 458],
        [212, 410],
        [181, 370],
      ],
      [
        [325, 424],
        [224, 397],
        [142, 324],
      ],
      [
        [362, 404],
        [285, 340],
        [231, 329],
      ],
    ],
    lip: [
      [166, 352],
      [155, 354],
      [167, 327],
      [193, 316],
    ],
    curl: 'M142 324C167 327 193 316 231 329C201 323 178 338 153 333Z',
    light: 'porcelain',
  },
  {
    name: 'near-wing',
    stage: 0,
    base: [387, 464],
    rails: [
      [
        [397, 406],
        [467, 350],
        [521, 338],
      ],
      [
        [451, 405],
        [552, 374],
        [643, 314],
      ],
      [
        [477, 473],
        [590, 434],
        [626, 372],
      ],
    ],
    lip: [
      [561, 332],
      [611, 345],
      [648, 329],
      [635, 356],
    ],
    curl: 'M521 338C561 332 611 345 643 314C632 341 609 351 578 346C555 342 537 339 521 338Z',
    light: 'glacier',
  },
  {
    name: 'front-cup',
    stage: 3,
    base: [389, 466],
    rails: [
      [
        [350, 459],
        [290, 403],
        [266, 348],
      ],
      [
        [367, 432],
        [375, 367],
        [419, 332],
      ],
      [
        [440, 453],
        [498, 397],
        [531, 313],
      ],
    ],
    lip: [
      [293, 323],
      [356, 355],
      [469, 311],
      [486, 285],
    ],
    curl: 'M266 348C293 323 356 355 419 332C469 311 486 285 531 313C482 301 478 334 422 349C356 365 318 334 281 349C275 351 271 351 266 348Z',
    light: 'porcelain',
  },
];

const mix = (a: Point, b: Point, t: number): Point => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
];
const point = ([x, y]: Point) => `${+x.toFixed(1)} ${+y.toFixed(1)}`;
const cubic = ([a, b, c, d]: Cubic, t: number) =>
  mix(mix(mix(a, b, t), mix(b, c, t), t), mix(mix(b, c, t), mix(c, d, t), t), t);
const trace = (c: Cubic) => c.slice(1).map(point).join(' ');

function etch(s: Surface) {
  const [a, m, b] = s.rails;
  const [a1, a2, b1, b2] = s.lip;
  const left: Cubic = [a[2], a1, a2, m[2]];
  const right: Cubic = [m[2], b1, b2, b[2]];
  const silhouette = `M${point(s.base)}C${a.map(point).join(' ')}C${trace(left)}C${trace(right)}C${point(b[1])} ${point(b[0])} ${point(s.base)}Z`;

  // Longitudinal bundles follow the curved surface, including its irregular
  // distal edge. Finer veins fork from those bundles, not from the stem.
  function rail(u: number): Cubic {
    const side = u < 0 ? a : b;
    const v = Math.abs(u);
    return [
      s.base,
      mix(m[0], side[0], v),
      mix(m[1], side[1], v),
      u < 0 ? cubic(left, 1 + u) : cubic(right, u),
    ];
  }
  const ribs: string[] = [];
  const fibres: string[] = [];
  const forks: string[] = [];
  const pleats: string[] = [];
  for (let i = 1; i < 32; i++) {
    const u = -1 + i / 16;
    const r = rail(u + 0.008 * Math.sin(i * 2.8));
    const line = `M${point(s.base)}C${trace(r)}`;
    (i % 4 === 0 ? ribs : fibres).push(line);
    if (i % 4 === 0) {
      const other = rail(u + 0.075);
      pleats.push(
        `${line}L${point(other[3])}C${point(other[2])} ${point(other[1])} ${point(s.base)}Z`
      );
    }
    for (let j = 0; j < 3; j++) {
      const start = 0.31 + j * 0.19 + 0.07 * Math.sin(i * 1.7 + j);
      const dir = (i % 2 ? 1 : -1) * 0.047;
      const next = rail(u + dir);
      forks.push(
        `M${point(cubic(r, start))}Q${point(cubic(r, start + 0.12))} ${point(cubic(next, start + 0.24))}`
      );
    }
  }
  const tip = m[2];
  const len = Math.hypot(tip[0] - s.base[0], tip[1] - s.base[1]);
  // Light crosses the keel rather than simply washing down the page.
  const width = Math.hypot(a[2][0] - b[2][0], a[2][1] - b[2][1]) * 0.62;
  const mid = cubic([s.base, ...m], 0.68);
  const cross = (sign: number): Point => [
    mid[0] - ((tip[1] - s.base[1]) / len) * width * sign,
    mid[1] + ((tip[0] - s.base[0]) / len) * width * sign,
  ];
  return {
    ...s,
    silhouette,
    tip,
    from: cross(-1),
    to: cross(1),
    ribs: ribs.join(''),
    fibres: fibres.join(''),
    forks: forks.join(''),
    pleats: pleats.join(''),
  };
}

const petals = surfaces.map(etch);
type Petal = (typeof petals)[number];
const colours = {
  porcelain: ['#497aaf', '#a8d7f0', '#9abfe6', '#658dc4', '#38679b', '#93bcd7'],
  glacier: ['#355b92', '#6999ba', '#9ac2e0', '#606fbb', '#465492', '#90b2d8'],
  ultramarine: ['#455da3', '#829dce', '#748cc6', '#3d599b', '#203f70', '#729bbd'],
  reverse: ['#628bb4', '#485b9c', '#485e9c', '#6e9eca', '#92b4d7', '#5377a0'],
  amber: ['#b77831', '#ffe29b', '#fff0bd', '#e7aa56', '#ae682d', '#f4cd83'],
};

const stamenLines = Array.from({ length: 42 }, (_, i) => {
  const level = Math.floor(i / 6);
  const t = (i % 6) / 5;
  const spread = 26 - level * 2.3;
  const x = (t - 0.5) * spread * 2 + Math.sin(i * 7) * 1.8;
  const y = -level * 6.4 - 9 * (1 - (2 * t - 1) ** 2);
  const dx = (t - 0.5) * (18 - level * 1.7);
  const ey = y - 10 - 4 * Math.cos(i * 5);
  return {
    stalk: `M${x * 0.78} ${y + 13}Q${x} ${y + 6} ${x + dx} ${ey}`,
    pollen: `M${x + dx} ${ey + 2.8}q${dx * 0.15 - 1} -2 ${dx * 0.28} -4`,
  };
});

export default function NightBloom({ step, complete }: { step: number; complete: boolean }) {
  const prefix = useId();
  const id = (name: string) => `${prefix}-bloom-${name}`;
  const paint = (name: string) => `url(#${id(name)})`;
  const stage = complete ? 4 : step;

  function petal(p: Petal) {
    const crown = p.name === 'crown';
    const shape = `#${id(p.name)}`;
    if (crown && !complete) {
      return stage >= 3 ? (
        <g key={p.name} className={styles.develop}>
          <use href={shape} fill="#102535" stroke="#7ab5e0" strokeWidth="5" strokeOpacity=".2" />
          <use
            href={shape}
            fill="none"
            stroke="#a8d2ef"
            strokeWidth="2.2"
            className={styles.waiting}
          />
        </g>
      ) : null;
    }
    if (p.stage > stage) return null;
    return (
      <g key={p.name} className={crown ? styles.illuminate : p.stage ? styles.unfold : undefined}>
        <use href={shape} fill={paint(`${p.name}-light`)} fillOpacity={crown ? 1 : 0.89} />
        <use href={shape} fill={paint(`${p.name}-shadow`)} />
        <path d={p.pleats} fill={crown ? '#7d441f' : '#1c345e'} opacity=".13" />
        <g fill="none" strokeLinecap="round" stroke={crown ? '#ffedbb' : '#def1ff'}>
          <path d={p.fibres} strokeWidth=".66" opacity=".52" />
          <path d={p.forks} strokeWidth=".52" opacity=".48" />
          <path d={p.ribs} strokeWidth="1.25" opacity=".64" />
        </g>
        <path d={p.curl} fill={paint(crown ? 'gold-turn' : 'silver-turn')} opacity=".89" />
        <use href={shape} fill={paint('paper')} opacity=".23" />
        <use
          href={shape}
          fill="none"
          stroke={crown ? '#ffe8aa' : '#abcde4'}
          strokeWidth={crown ? 1.9 : 1.15}
          strokeOpacity=".85"
        />
        {complete && !crown && (
          <g className={styles.illuminate}>
            <use href={shape} fill={paint('reflection')} />
            <use href={shape} fill="none" stroke={paint('rim-gold')} strokeWidth="2.6" />
            <path d={p.ribs} fill="none" stroke={paint('rim-gold')} strokeWidth="1.3" />
          </g>
        )}
      </g>
    );
  }

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 800 720"
      width="100%"
      height="100%"
      aria-hidden="true"
      focusable="false"
      className={styles.plate}
    >
      <defs>
        <linearGradient id={id('stem')} x1="0" x2=".95" y1=".4" y2=".6">
          <stop stopColor="#0d2943" />
          <stop offset=".37" stopColor="#36577e" />
          <stop offset=".62" stopColor="#82a9c1" />
          <stop offset="1" stopColor="#254364" />
        </linearGradient>
        <linearGradient id={id('stem-fade')} x1="0" x2="0" y1="0" y2="1">
          <stop offset=".55" stopColor="white" />
          <stop offset=".85" stopColor="#adadad" />
          <stop offset="1" stopColor="black" />
        </linearGradient>
        <mask
          id={id('stem-mask')}
          maskUnits="userSpaceOnUse"
          x="290"
          y="406"
          width="190"
          height="246"
        >
          <rect x="290" y="406" width="190" height="246" fill={paint('stem-fade')} />
        </mask>
        <linearGradient id={id('silver-turn')} x1="0" x2=".33" y1="0" y2="1">
          <stop stopColor="#ecf8ff" />
          <stop offset=".36" stopColor="#bdd9ec" />
          <stop offset=".65" stopColor="#6d8fb7" />
          <stop offset="1" stopColor="#324c82" />
        </linearGradient>
        <linearGradient id={id('gold-turn')} x1="0" x2=".32" y1="0" y2="1">
          <stop stopColor="#fff7d1" />
          <stop offset=".47" stopColor="#ffdc8c" />
          <stop offset="1" stopColor="#bb7d39" />
        </linearGradient>
        <radialGradient id={id('blue-air')}>
          <stop stopColor="#629dca" stopOpacity=".17" />
          <stop offset=".6" stopColor="#536dc4" stopOpacity=".065" />
          <stop offset="1" stopColor="#4667a3" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={id('radiance')}>
          <stop stopColor="#fff0b0" stopOpacity=".89" />
          <stop offset=".2" stopColor="#ffce76" stopOpacity=".63" />
          <stop offset=".51" stopColor="#ebb35e" stopOpacity=".24" />
          <stop offset="1" stopColor="#c79463" stopOpacity="0" />
        </radialGradient>
        <radialGradient
          id={id('reflection')}
          gradientUnits="userSpaceOnUse"
          cx="433"
          cy="228"
          r="205"
        >
          <stop stopColor="#ffcf70" stopOpacity=".87" />
          <stop offset=".4" stopColor="#f4cc99" stopOpacity=".66" />
          <stop offset=".69" stopColor="#ddbcab" stopOpacity=".31" />
          <stop offset="1" stopColor="#8f9ec4" stopOpacity="0" />
        </radialGradient>
        <radialGradient
          id={id('rim-gold')}
          gradientUnits="userSpaceOnUse"
          cx="433"
          cy="228"
          r="229"
        >
          <stop stopColor="#ffefb5" />
          <stop offset=".55" stopColor="#ffdc96" stopOpacity=".86" />
          <stop offset="1" stopColor="#c7cdef" stopOpacity="0" />
        </radialGradient>
        {/* A small static grain tile is shared by the translucent surfaces. */}
        <filter
          id={id('emulsion')}
          x="0%"
          y="0%"
          width="100%"
          height="100%"
          colorInterpolationFilters="sRGB"
        >
          <feTurbulence
            type="fractalNoise"
            baseFrequency=".7"
            numOctaves="2"
            stitchTiles="stitch"
          />
          <feColorMatrix type="saturate" values="0" />
          <feComponentTransfer>
            <feFuncR type="linear" slope="2" intercept="-.5" />
            <feFuncG type="linear" slope="2" intercept="-.5" />
            <feFuncB type="linear" slope="2" intercept="-.5" />
          </feComponentTransfer>
        </filter>
        <pattern id={id('paper')} width="80" height="80" patternUnits="userSpaceOnUse">
          <rect width="80" height="80" filter={paint('emulsion')} />
        </pattern>
        {petals.map((p) => (
          <g key={p.name}>
            <path id={id(p.name)} d={p.silhouette} />
            <linearGradient
              id={id(`${p.name}-light`)}
              gradientUnits="userSpaceOnUse"
              x1={p.from[0]}
              y1={p.from[1]}
              x2={p.to[0]}
              y2={p.to[1]}
            >
              {colours[p.light].map((c, i) => (
                <stop key={i} offset={[0, 0.23, 0.41, 0.58, 0.77, 1][i]} stopColor={c} />
              ))}
            </linearGradient>
            <linearGradient
              id={id(`${p.name}-shadow`)}
              gradientUnits="userSpaceOnUse"
              x1={p.base[0]}
              y1={p.base[1]}
              x2={p.tip[0]}
              y2={p.tip[1]}
            >
              <stop stopColor={p.stage === 4 ? '#744322' : '#192c55'} stopOpacity=".81" />
              <stop
                offset=".38"
                stopColor={p.stage === 4 ? '#c28e43' : '#3a5b88'}
                stopOpacity=".45"
              />
              <stop
                offset=".79"
                stopColor={p.stage === 4 ? '#fff1aa' : '#deeefd'}
                stopOpacity=".12"
              />
              <stop
                offset="1"
                stopColor={p.stage === 4 ? '#fff4bd' : '#e5f7ff'}
                stopOpacity=".34"
              />
            </linearGradient>
          </g>
        ))}
      </defs>
      <ellipse cx="395" cy="318" rx="313" ry="244" fill={paint('blue-air')} />
      {complete && (
        <ellipse
          className={styles.illuminate}
          cx="435"
          cy="219"
          rx="204"
          ry="188"
          fill={paint('radiance')}
          opacity=".64"
        />
      )}
      <g mask={paint('stem-mask')}>
        <path
          d="M383 432C379 469 408 504 398 550C390 589 359 618 331 652L340 653C374 620 403 592 413 552C425 506 401 469 408 439Z"
          fill={paint('stem')}
        />
        <g fill="none" stroke="#b1d6e0">
          <path
            d="M390 449C391 483 409 509 402 548S367 615 335 652"
            strokeWidth="1.4"
            opacity=".83"
          />
          <path
            d="M397 459C400 489 417 516 407 553S371 618 339 652"
            strokeWidth=".75"
            opacity=".59"
          />
        </g>
        <path
          d="M404 506C421 491 437 473 443 454C441 480 426 507 408 519Z"
          fill={paint('stem')}
          stroke="#83a6bf"
          strokeWidth=".8"
        />
      </g>
      <path
        d="M380 469C364 452 330 455 310 427C342 447 355 429 389 441C408 440 427 421 450 413C440 439 415 462 399 477Q390 483 380 469Z"
        fill={paint('stem')}
        stroke="#64829e"
        strokeWidth=".9"
      />
      {petals.slice(0, 6).map(petal)}
      <g transform="translate(410 351) rotate(17)">
        <path d="M-19 19Q-20 -9 -7 -50Q-1 -67 4 -58Q18 -34 17 10L8 22Z" fill={paint('stem')} />
        <path
          d={stamenLines.map((s) => s.stalk).join('')}
          fill="none"
          stroke={complete ? '#d5bb98' : '#98b7d4'}
          strokeWidth="1.5"
        />
        <path
          d={stamenLines.map((s) => s.pollen).join('')}
          fill="none"
          stroke={complete ? '#ffe7b0' : '#d2e4ef'}
          strokeWidth="3.1"
          strokeLinecap="round"
        />
      </g>
      {petals.slice(6).map(petal)}
      {complete && (
        <ellipse
          cx="432"
          cy="220"
          rx="217"
          ry="180"
          fill={paint('radiance')}
          className={styles.exposure}
        />
      )}
    </svg>
  );
}
