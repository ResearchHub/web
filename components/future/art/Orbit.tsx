import { useId } from 'react';
import styles from './Orbit.module.css';

const R = 216;
const PI = Math.PI;
const RAD = PI / 180;
const OPENING = 0.275;
const POLE = Math.sqrt(1 - OPENING ** 2);
const PLANE = `translate(400 349) rotate(-25)`;
const RING_PLANE = `${PLANE} scale(1 ${OPENING})`;

// Project a weather map onto the visible hemisphere. Turning the parallels through
// a few local vortices gives the cloud belts their long curls and close-packed eyes.
const EYES = [
  [24, 21, 22, 7.5, 5.2],
  [-36, 44, 18, 5.5, -4.1],
  [56, -8, 20, 6, 3.6],
  [-15, -16, 16, 5, -3.2],
];

function parallel(latitude: number, start = 0, end = 1, samples = 84) {
  const horizon = Math.acos(
    Math.max(-1, Math.min(1, (-Math.tan(latitude * RAD) * OPENING) / POLE))
  );
  const points = [];
  for (let i = 0; i <= samples; i++) {
    let lon = (2 * (start + ((end - start) * i) / samples) - 1) * horizon;
    let lat = latitude * RAD;
    lat +=
      Math.cos(lat) *
      (0.014 * Math.sin(lon * 6 + lat * 8) +
        0.008 * Math.cos(lon * 13 - lat * 7) +
        0.004 * Math.sin(lon * 27 + lat * 18));
    for (const [x, y, w, h, spin] of EYES) {
      const u = (lon / RAD - x) / w;
      const v = (lat / RAD - y) / h;
      const d = u * u + v * v;
      if (d >= 5) continue;
      const angle = spin * Math.exp(-d * 1.55);
      lon = (x + (u * Math.cos(angle) - v * Math.sin(angle)) * w) * RAD;
      lat = (y + (u * Math.sin(angle) + v * Math.cos(angle)) * h) * RAD;
    }
    const x = R * Math.cos(lat) * Math.sin(lon);
    const y = R * (Math.cos(lat) * Math.cos(lon) * OPENING - Math.sin(lat) * POLE);
    points.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  }
  return points;
}

const BELTS: [number, number, string, number][] = [
  [-71, -52, '#777fde', 0.6],
  [-53, -46, '#203e9c', 0.7],
  [-45, -35, '#a5b5f9', 0.55],
  [-34, -26, '#26348a', 0.65],
  [-25, -19, '#4469b6', 0.9],
  [-18, -12, '#a6c1ee', 0.7],
  [-12, -3, '#202d80', 0.67],
  [-3, 5, '#4658a9', 0.8],
  [5, 14, '#bdcdec', 0.73],
  [14, 19, '#3455a3', 0.78],
  [19, 22, '#d0ddfb', 0.66],
  [22, 30, '#344995', 0.75],
  [30, 36, '#adcbfb', 0.75],
  [36, 41, '#4c6eab', 0.7],
  [41, 47, '#c2d5f6', 0.63],
  [48, 56, '#4861ab', 0.71],
  [57, 64, '#91b5ed', 0.69],
  [65, 75, '#3f5b9c', 0.66],
  [76, 89, '#adc9f2', 0.64],
];

const belts = BELTS.map(([a, b, fill, opacity]) => ({
  fill,
  opacity,
  d: `M${parallel(a).join(' ')}L${parallel(b).reverse().join(' ')}Z`,
}));

function hash(n: number) {
  // Integer noise is bit-identical in the build runtime and mobile browsers.
  const a = Math.imul(n ^ 0x9e3779b9, 0x21f0aaad);
  const b = Math.imul(a ^ (a >>> 16), 0x735a2d97);
  return ((b ^ (b >>> 15)) >>> 0) / 4294967296;
}

// Short, broken lines read like photographic detail from afar and intaglio up close.
const filaments = Array.from({ length: 118 }, (_, i) => {
  const lat = -66 + i * 1.27 + hash(i) * 0.65;
  const start = hash(i + 46) * 0.43;
  const end = 0.56 + hash(i + 83) * 0.44;
  return {
    d: `M${parallel(lat, start, end, 64).join(' ')}`,
    stroke: i % 4 === 1 ? '#152b78' : i % 4 === 2 ? '#7495e3' : '#e1f4ff',
    opacity: 0.23 + hash(i + 8) * 0.43,
    width: 0.45 + hash(i + 72) ** 2 * 1.8,
  };
});

// Radial divisions are specified in the unforeshortened orbital plane.
const RINGS = [
  { inner: 223, outer: 235, opacity: 0.46, cuts: [226, 232] },
  { inner: 240, outer: 271, opacity: 0.7, cuts: [245, 253, 266] },
  { inner: 277, outer: 320, opacity: 1, cuts: [280, 293, 310, 317] },
  { inner: 326, outer: 365, opacity: 0.77, cuts: [335, 341, 355, 362] },
];

function disc(r: number) {
  const radius = r.toFixed(2);
  const diameter = (2 * r).toFixed(2);
  return `M${radius} 0a${radius} ${radius} 0 1 1 -${diameter} 0a${radius} ${radius} 0 1 1 ${diameter} 0Z`;
}

const ringPlates = RINGS.map(({ inner, outer, cuts }, stage) => ({
  annulus: disc(outer) + disc(inner),
  dark: cuts.map((r, i) => disc(r) + disc(r + (i % 3 ? 0.8 : 1.8))).join(''),
  grooves: Array.from({ length: Math.floor((outer - inner) / 2.4) }, (_, i) => {
    const r = inner + i * 2.4 + hash(i + stage * 10) * 1.3;
    return disc(r) + disc(r + 0.35 + hash(i + 92) * 0.85);
  }).join(''),
}));

type OrbitProps = { step: number; complete: boolean };

export default function Orbit({ step, complete }: OrbitProps) {
  const prefix = useId();
  const id = (name: string) => `${prefix}-${name}`;
  const paint = (name: string) => `url(#${id(name)})`;
  const stage = complete ? 3 : step;

  function rings(face: 'near' | 'far') {
    return (
      <g transform={RING_PLANE}>
        <g clipPath={paint(face)}>
          {RINGS.map((_, i) =>
            i <= stage ? (
              <g key={i} className={i ? styles.accrete : undefined}>
                <use href={`#${id(`plate${i}`)}`} />
              </g>
            ) : null
          )}
        </g>
      </g>
    );
  }

  return (
    <svg
      viewBox="0 0 800 720"
      width="100%"
      height="100%"
      aria-hidden="true"
      focusable="false"
      className={styles.art}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <clipPath id={id('globe')}>
          <circle r={R} />
        </clipPath>
        <clipPath id={id('near')}>
          <rect x="-380" y="0" width="760" height="380" />
        </clipPath>
        <clipPath id={id('far')}>
          <rect x="-380" y="-380" width="760" height="380" />
        </clipPath>
        <radialGradient id={id('aureole')}>
          <stop offset=".72" stopColor="#4063df" stopOpacity="0" />
          <stop offset=".825" stopColor="#497ffd" stopOpacity=".33" />
          <stop offset=".864" stopColor="#4a70f3" stopOpacity=".13" />
          <stop offset="1" stopColor="#3c57c6" stopOpacity="0" />
        </radialGradient>
        <linearGradient
          id={id('ring')}
          x1="-365"
          y1="110"
          x2="362"
          y2="-105"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#85a6ef" />
          <stop offset=".095" stopColor="#bdd8ff" />
          <stop offset=".22" stopColor="#6885cb" />
          <stop offset=".42" stopColor="#495caa" />
          <stop offset=".65" stopColor="#7b98dd" />
          <stop offset=".82" stopColor="#a1c9fa" />
          <stop offset=".94" stopColor="#edeeff" />
          <stop offset="1" stopColor="#8388d4" />
        </linearGradient>
        <linearGradient id={id('silver')} x1="0" y1="0" x2=".28" y2="1">
          <stop stopColor="#8b9edc" />
          <stop offset=".39" stopColor="#edf4ff" />
          <stop offset=".57" stopColor="#819dd5" />
          <stop offset="1" stopColor="#e4edff" />
        </linearGradient>
        <linearGradient id={id('edge')} x1=".12" y1=".9" x2=".74" y2=".04">
          <stop stopColor="#6974e8" stopOpacity=".55" />
          <stop offset=".45" stopColor="#80a9ff" stopOpacity=".13" />
          <stop offset=".78" stopColor="#acdaff" stopOpacity=".75" />
          <stop offset="1" stopColor="#d2ebff" />
        </linearGradient>
        <radialGradient id={id('night')} cx=".77" cy=".14" r=".95">
          <stop offset=".1" stopColor="#b0d7ff" stopOpacity=".16" />
          <stop offset=".37" stopColor="#3049a7" stopOpacity=".12" />
          <stop offset=".55" stopColor="#15225a" stopOpacity=".51" />
          <stop offset=".71" stopColor="#090f36" stopOpacity=".86" />
          <stop offset=".88" stopColor="#060b28" stopOpacity=".97" />
          <stop offset="1" stopColor="#0d173c" stopOpacity=".98" />
        </radialGradient>
        <radialGradient id={id('air')} cx=".5" cy=".5" r=".5">
          <stop offset=".83" stopColor="#819cfb" stopOpacity="0" />
          <stop offset=".95" stopColor="#7090f0" stopOpacity=".07" />
          <stop offset=".988" stopColor="#abc7ff" stopOpacity=".30" />
          <stop offset="1" stopColor="#deedff" stopOpacity=".55" />
        </radialGradient>
        <radialGradient id={id('blue-glow')}>
          <stop stopColor="#d4edff" stopOpacity=".85" />
          <stop offset=".18" stopColor="#8fc8ff" stopOpacity=".58" />
          <stop offset=".52" stopColor="#5682ff" stopOpacity=".2" />
          <stop offset="1" stopColor="#445fff" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={id('corona')}>
          <stop stopColor="#fff8d7" />
          <stop offset=".085" stopColor="#fff0b0" />
          <stop offset=".19" stopColor="#ffd17b" stopOpacity=".91" />
          <stop offset=".38" stopColor="#ffa73c" stopOpacity=".46" />
          <stop offset=".66" stopColor="#f1994d" stopOpacity=".14" />
          <stop offset="1" stopColor="#f39c56" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={id('gilding')} cx="510" cy="158" r="151" gradientUnits="userSpaceOnUse">
          <stop stopColor="#ffdc99" stopOpacity=".92" />
          <stop offset=".24" stopColor="#ffc376" stopOpacity=".65" />
          <stop offset=".65" stopColor="#f9ac76" stopOpacity=".22" />
          <stop offset="1" stopColor="#efa07d" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={id('glint')}>
          <stop stopColor="#fdbd6d" stopOpacity="0" />
          <stop offset=".32" stopColor="#ffd288" stopOpacity=".5" />
          <stop offset=".52" stopColor="#fff9dc" />
          <stop offset=".64" stopColor="#ffdc94" stopOpacity=".77" />
          <stop offset="1" stopColor="#ffc77a" stopOpacity="0" />
        </linearGradient>
        {/* Two static photographic grain scales; no animated noise or displacement. */}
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
            baseFrequency=".019 .095"
            numOctaves="3"
            seed="12"
            result="clouds"
          />
          <feTurbulence type="fractalNoise" baseFrequency=".54" numOctaves="1" seed="41" />
          <feComposite in2="clouds" operator="arithmetic" k2=".44" k3=".56" />
          <feColorMatrix
            type="matrix"
            values="1.6 0 0 0 -.31  0 1.5 0 0 -.22  0 0 1.25 0 -.04  0 0 0 0 1"
          />
        </filter>
        {ringPlates.map(({ annulus, dark, grooves }, i) => (
          <g key={i} id={id(`plate${i}`)} fillRule="evenodd">
            <path d={annulus} fill={paint('ring')} opacity={RINGS[i].opacity} />
            <path d={dark} fill="#16224b" opacity=".8" />
            <path d={grooves} fill={paint('silver')} opacity=".8" />
            <circle
              r={RINGS[i].outer}
              fill="none"
              stroke={paint('silver')}
              strokeWidth={i === 2 ? 1.55 : 1}
            />
          </g>
        ))}
      </defs>

      <circle cx="400" cy="349" r="261" fill={paint('aureole')} />
      {rings('far')}
      <g transform="translate(400 349)">
        <circle r={R} fill="#6787c9" />
        <g transform="rotate(-25)" clipPath={paint('globe')}>
          {belts.map(({ d, ...props }, i) => (
            <path key={i} d={d} {...props} />
          ))}
          <g fill="none" strokeLinecap="round">
            {filaments.map(({ d, stroke, opacity, width }, i) => (
              <path key={i} d={d} stroke={stroke} opacity={opacity} strokeWidth={width} />
            ))}
          </g>
          <rect
            x={-R}
            y={-R}
            width={2 * R}
            height={2 * R}
            filter={paint('emulsion')}
            className={styles.texture}
          />
          {/* The rings cast a narrow, curved umbra onto the cloud deck. */}
          <path d="M-221 -20 Q-49 90 217 -17 Q-33 111 -221 -12Z" fill="#12173e" opacity=".48" />
          {stage >= 2 && (
            <path
              d="M-221 -12 Q-35 111 219 -19 Q-36 125 -221 -4Z"
              fill="#141946"
              fillOpacity=".4"
              className={styles.develop}
            />
          )}
        </g>
        <circle r={R} fill={paint('night')} />
        <circle r={R} fill={paint('air')} />
        <circle r={R} fill="none" stroke={paint('edge')} strokeWidth="1.6" />
      </g>
      {rings('near')}
      {stage >= 3 && !complete && (
        <g transform="translate(510 163)">
          <g className={styles.develop}>
            <circle r="33" fill={paint('blue-glow')} />
            <circle r="10.5" fill="#182454" stroke="#799df9" strokeWidth="3.6" />
            <circle r="9.3" fill="none" stroke="#d3e7ff" strokeWidth="1.55" />
            <path d="M-12 1A12 12 0 0 1 3 -11.6" fill="none" stroke="#e0f6ff" strokeWidth="1.65" />
          </g>
        </g>
      )}
      {complete && (
        <g className={styles.develop}>
          <circle cx="400" cy="349" r={R} fill={paint('gilding')} />
          <circle cx="400" cy="349" r={R} fill="none" stroke={paint('gilding')} strokeWidth="4" />
          <path
            d="M518 185 Q557 211 582 250 M527 190 Q554 206 573 231"
            fill="none"
            stroke={paint('gilding')}
            strokeWidth="2"
          />
          <g transform="translate(510 163)">
            <circle r="75" fill={paint('corona')} />
            <g className={styles.ignite}>
              <path
                d="M-98 0 Q-8 -1 -4 -3 L0 -53 L3 -5 Q8 -1 104 0 Q10 1 4 3 L0 50 L-3 5 Q-11 1 -98 0Z"
                fill={paint('glint')}
                transform="rotate(-11)"
              />
              <path
                d="M-30 -30 L-1 -5 L21 -29 L5 0 L32 28 L1 5 L-24 34 L-5 1Z"
                fill="#ffe2a2"
                opacity=".81"
              />
              <ellipse rx="25" ry="3" transform="rotate(-11)" fill="#fff2c2" opacity=".74" />
              <circle r="6.8" fill="#fffbe2" />
            </g>
          </g>
        </g>
      )}
    </svg>
  );
}
