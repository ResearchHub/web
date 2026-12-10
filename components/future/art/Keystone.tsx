import { useId } from 'react';
import styles from './Keystone.module.css';

type Paint = (name: string) => string;
type Point = [number, number];
const xy = ([x, y]: Point) => `${+x.toFixed(2)},${+y.toFixed(2)}`;
const polygon = (...corners: Point[]) => `M${corners.map(xy).join('L')}Z`;
const line = (a: Point, b: Point) => `M${xy(a)}L${xy(b)}`;
const times = (n: number, fn: (i: number) => string) =>
  Array.from({ length: n }, (_, i) => fn(i)).join('');

// Draw in the elevation of the gate. The second displacement is the receding
// axis of the stone; the final shear places the entire drawing on the sheet.
const depth = (x: number, y: number, z = 0): Point => [x + 84 * z, y - 64 * z];
const rx = (r: number) => 132 + 102 * r;
const ry = (r: number) => 145 + 73 * r;
function rim(r: number, degrees: number, z = 0) {
  const a = (degrees * Math.PI) / 180;
  return depth(rx(r) * Math.sin(a), -ry(r) * Math.cos(a), z);
}
const turn = (r: number, a: number, b: number, z = 0) =>
  `A${rx(r)},${ry(r)} 0 0 ${b > a ? 1 : 0} ${xy(rim(r, b, z))}`;
const arc = (r: number, a: number, b: number, z = 0) => `M${xy(rim(r, a, z))}${turn(r, a, b, z)}`;
const band = (r: number, s: number, a: number, b: number, z = 0) =>
  `${arc(s, a, b, z)}L${xy(rim(r, b, z))}${turn(r, b, a, z)}Z`;
const vault = (r: number, a: number, b: number, near = 0, far = 1) =>
  `${arc(r, a, b, near)}L${xy(rim(r, b, far))}${turn(r, b, a, far)}Z`;
const section = (a: number) => polygon(rim(0, a), rim(1, a), rim(1, a, 1), rim(0, a, 1));

const keyAngle = 12;
const keyFace = band(0, 1, -keyAngle, keyAngle);
const bays = [
  { a: -90, b: -50, stage: 0 },
  { a: -50, b: -keyAngle, stage: 1 },
  { a: keyAngle, b: 43, stage: 3 },
  { a: 43, b: 73, stage: 2 },
  { a: 73, b: 90, stage: 0 },
];

function Gradients({ id }: { id: string }) {
  return (
    <>
      <linearGradient
        id={`${id}-face`}
        x1="-186"
        y1="-182"
        x2="165"
        y2="110"
        gradientUnits="userSpaceOnUse"
      >
        <stop stopColor="#92cbd5" />
        <stop offset=".18" stopColor="#68aecc" />
        <stop offset=".43" stopColor="#32779e" />
        <stop offset=".72" stopColor="#205378" />
        <stop offset="1" stopColor="#123956" />
      </linearGradient>
      <linearGradient id={`${id}-roof`} x1="13%" y1="0%" x2="83%" y2="100%">
        <stop stopColor="#b5ecf1" />
        <stop offset=".28" stopColor="#73afc1" />
        <stop offset=".6" stopColor="#477d9a" />
        <stop offset="1" stopColor="#1f506a" />
      </linearGradient>
      <linearGradient
        id={`${id}-shell`}
        x1="12"
        y1="-253"
        x2="226"
        y2="0"
        gradientUnits="userSpaceOnUse"
      >
        <stop stopColor="#b4dde1" />
        <stop offset=".26" stopColor="#73adbf" />
        <stop offset=".43" stopColor="#89bcc8" />
        <stop offset=".72" stopColor="#487b95" />
        <stop offset="1" stopColor="#315d76" />
      </linearGradient>
      <linearGradient id={`${id}-reveal`} x1="8%" y1="70%" x2="95%" y2="22%">
        <stop stopColor="#0b2338" />
        <stop offset=".3" stopColor="#163e57" />
        <stop offset=".76" stopColor="#296078" />
        <stop offset="1" stopColor="#477c91" />
      </linearGradient>
      <linearGradient id={`${id}-polish`} x1="0%" y1="0%" x2="100%" y2="65%">
        <stop stopColor="#9bced9" />
        <stop offset=".21" stopColor="#4a8ba9" />
        <stop offset=".43" stopColor="#a1d9e7" />
        <stop offset=".67" stopColor="#5789a3" />
        <stop offset="1" stopColor="#34637e" />
      </linearGradient>
      <linearGradient id={`${id}-flute`}>
        <stop stopColor="#082b44" />
        <stop offset=".32" stopColor="#16415b" />
        <stop offset="1" stopColor="#6fa9bd" />
      </linearGradient>
      <radialGradient id={`${id}-ground`}>
        <stop stopColor="#020e18" stopOpacity=".84" />
        <stop offset=".57" stopColor="#031726" stopOpacity=".55" />
        <stop offset="1" stopColor="#011424" stopOpacity="0" />
      </radialGradient>
      <pattern
        id={`${id}-tooling`}
        width="31"
        height="19"
        patternUnits="userSpaceOnUse"
        patternTransform="rotate(-37)"
      >
        <path
          d="M0 1h31M0 4h6m2 0h16m3 0h4M0 7h21m3 0h7M1 11h29M0 15h13m2 0h16M8 17h8"
          stroke="#d3edf0"
          strokeWidth=".66"
          opacity=".69"
        />
        <path d="M0 1.8h31M3 8h12m3 0h13M0 12h24" stroke="#092d42" strokeWidth=".85" opacity=".9" />
      </pattern>
      <pattern
        id={`${id}-slate`}
        width="164"
        height="118"
        patternUnits="userSpaceOnUse"
        patternTransform="rotate(13)"
      >
        <g fill="none" strokeLinecap="round">
          <path
            d="M-6 101l13-8 12-1 16-10 12 1 6-4 9 1 15-12 9 1 17-11 13-3 15-12 17-1 21-14M22 90l8 1 15-7 12 1m30-13 11-2 12-12M76 68l2-7 9-6M126 45l5-8 7-3"
            stroke="#062e47"
            opacity=".52"
            strokeWidth="1.2"
          />
          <path
            d="M-6 102l13-8 12-1 16-10 12 1 6-4 9 1 15-12 9 1 17-11 13-3 15-12 17-1 21-14M29 91l8-5m76-31 13-9"
            stroke="#bce2db"
            opacity=".64"
            strokeWidth=".8"
          />
          <path
            d="M5 38l4-1m1 0h6m7-8 9-3m23 22 4-3m21 53 5-2m61-85 7-4M98 22l1-.8m47 70 3-1"
            stroke="#cae7e9"
            opacity=".74"
            strokeWidth=".9"
          />
        </g>
      </pattern>
    </>
  );
}

function Drafting() {
  const scale = (x: number, top: number, n: number, direction: number) =>
    times(n, (i) => `M${x},${top + i * 6}h${direction * (i % 5 === 0 ? 9 : 4)}`);
  const arcDivisions = times(38, (i) => {
    const a = -82 + i * 2;
    return line(rim(1.28, a), rim(i % 5 === 0 ? 1.39 : 1.325, a));
  });
  return (
    <g fill="none" stroke="#72bcd0" strokeWidth=".8">
      <g opacity=".36" strokeDasharray="9 3 1 3">
        <path d="M-283 0H366M-268 199H350M0-268V-230M0-199V-148M0-117V34M-260 218 9 13M233 211 366 110M-241-66V172M316-94V166" />
        <path d={arc(1.21, -90, -11) + arc(1.2, 36, 76, 1) + arc(-0.17, 33, 89)} />
      </g>
      <g opacity=".74">
        <path d="M-255 17H-279M-255 157H-279M-271 10V164M-272 198V224M-249 194V233M-251 224H-126M-118 214H114M123 224H250M235 204V234M-121 218V229M120 218V229M-257 224l7-3-3 6M249 224l-7 3 3-6M341-61V99M331-58h17M331 97h17" />
        <path d={scale(-271, 17, 24, 1) + scale(341, -52, 25, -1)} />
        <path d={arc(1.28, -82, -8) + arcDivisions} />
        <path d="M-259-68l7 2-4 6M-57-253l-3 7 8-1M-3-239h6m-3-4v8M-5 0h10m-5-5v10" />
      </g>
      <g opacity=".37">
        <path d="M-274 207H305M-274 211H-26M254 208l107-82M260 210l106-81M-262 221l109-84M-219-138l39-30M-231-130l19-14M266-181l46-35M280-174l27-20" />
      </g>
    </g>
  );
}

// One quarry block, with three separately lit planes. All adjoining pieces
// share these exact axes, including the sill, capitals, voussoirs and key.
function Ashlar({
  l,
  r,
  y,
  h,
  near = 0,
  far = 1,
  paint,
}: {
  l: number;
  r: number;
  y: number;
  h: number;
  near?: number;
  far?: number;
  paint: Paint;
}) {
  const p = (x: number, height: number, z: number) => depth(x, y + height, z);
  const front = polygon(p(l, 0, near), p(r, 0, near), p(r, h, near), p(l, h, near));
  const side = polygon(p(r, 0, near), p(r, 0, far), p(r, h, far), p(r, h, near));
  const lid = polygon(p(l, 0, near), p(r, 0, near), p(r, 0, far), p(l, 0, far));
  return (
    <g strokeLinejoin="round">
      <path d={side} fill={paint('reveal')} stroke="#5692a9" strokeWidth=".95" />
      <path d={front} fill={paint('face')} stroke="#548ba5" strokeWidth="1" />
      <path d={lid} fill={paint('roof')} stroke="#a1d0d7" strokeWidth=".92" />
      <path d={front + lid} fill={paint('tooling')} opacity=".42" />
      <path
        d={line(p(l, h - 2, near), p(r, h - 2, near)) + line(p(r, h - 2, near), p(r, h - 2, far))}
        stroke="#062a42"
        strokeWidth="1.3"
      />
    </g>
  );
}

function Pier({ l, paint }: { l: number; paint: Paint }) {
  const r = l + 102;
  const flank = polygon(depth(r, 3), depth(r, 3, 1), depth(r, 166, 1), depth(r, 166));
  const sideCuts = [0.09, 0.21, 0.73, 0.85]
    .map((z) =>
      polygon(depth(r, 22, z), depth(r, 18, z + 0.055), depth(r, 146, z + 0.055), depth(r, 153, z))
    )
    .join('');
  const facets = [13, 30, 66, 83]
    .map((v, i) => {
      const x = l + v;
      const end = i === 1 || i === 2 ? 134 : 145;
      return `M${x} 23l4-5 4 5V${end}l-8 8Z`;
    })
    .join('');
  return (
    <g>
      <Ashlar l={l - 11} r={r + 11} y={179} h={20} near={-0.13} far={1.13} paint={paint} />
      <Ashlar l={l - 6} r={r + 6} y={165} h={14} near={-0.06} far={1.06} paint={paint} />
      <path d={flank} fill={paint('reveal')} stroke="#77aabd" strokeWidth="1.2" />
      <path d={flank} fill={paint('tooling')} opacity=".27" />
      <path d={sideCuts} fill="#103349" stroke="#6b9cb0" strokeWidth=".95" />
      <path
        d={
          line(depth(r, 18, 0.35), depth(r, 151, 0.35)) +
          line(depth(r, 18, 0.64), depth(r, 151, 0.64))
        }
        stroke="#54869d"
        opacity=".7"
        strokeWidth=".9"
      />
      <rect
        x={l}
        y="3"
        width="102"
        height="162"
        fill={paint('face')}
        stroke="#87baca"
        strokeWidth="1.2"
      />
      <rect x={l} y="3" width="102" height="162" fill={paint('slate')} />
      <rect x={l} y="3" width="102" height="162" fill={paint('tooling')} opacity=".42" />
      <path d={facets} fill={paint('flute')} stroke="#87bccb" strokeWidth=".85" />
      <path
        d={`M${l + 48} 15l3 5v86l-3 9-1-8V20Z`}
        fill="#123d58"
        stroke="#81b3c4"
        strokeWidth=".7"
      />
      <path
        d={`M${l + 3} 14V157m3-143v142m${90} -142v142M${l + 2} 158h98`}
        fill="none"
        stroke="#a1c9d1"
        opacity=".76"
        strokeWidth=".8"
      />
      <Ashlar l={l - 4} r={r + 4} y={-3} h={14} near={-0.04} far={1.04} paint={paint} />
    </g>
  );
}

type Bay = (typeof bays)[number];
// Tangency divides the exposed extrados from the underside seen through the
// aperture. Only draw surfaces facing the observer, not two stacked arches.
function Vault({ bay: { a, b, stage }, built, paint }: { bay: Bay; built: boolean; paint: Paint }) {
  return (
    <g key={String(built)} className={built && stage ? styles.develop : undefined}>
      {[0, 1].map((r) => {
        const from = r ? Math.max(-39, a) : a;
        const to = r ? b : Math.min(-34, b);
        if (to <= from) return null;
        const skin = vault(r, from, to);
        const seats = Math.max(1, Math.round((to - from) / 9));
        const seams = times(seats + 1, (i) => {
          const angle = from + (i * (to - from)) / seats;
          return line(rim(r, angle), rim(r, angle, 1));
        });
        const coffers = times(seats, (i) => {
          const inset = (to - from) / seats;
          return vault(r, from + (i + 0.12) * inset, from + (i + 0.88) * inset, 0.16, 0.79);
        });
        return (
          <g key={r}>
            <path
              d={skin}
              fill={built ? paint(r ? 'shell' : 'reveal') : '#10374c'}
              fillOpacity={built ? 1 : 0.34}
              stroke="#77b5c7"
              strokeWidth=".98"
            />
            {built && <path d={skin} fill={paint('tooling')} opacity={r ? 0.66 : 0.31} />}
            <path
              d={coffers}
              fill={r ? 'none' : '#0a2439'}
              fillOpacity=".61"
              stroke={r ? '#4b8197' : '#6193a8'}
              strokeWidth=".8"
              opacity={built ? 0.88 : 0.43}
            />
            <path
              d={arc(r, from, to, 0.055) + arc(r, from, to, 0.91) + seams}
              fill="none"
              stroke={built ? '#214d67' : '#78aebd'}
              strokeWidth="1.1"
            />
            <path d={arc(r, from, to, 1)} fill="none" stroke="#a8d7dc" strokeWidth="1.25" />
          </g>
        );
      })}
    </g>
  );
}

function Archivolt({
  bay: { a, b, stage },
  built,
  paint,
}: {
  bay: Bay;
  built: boolean;
  paint: Paint;
}) {
  const face = band(0, 1, a, b);
  const stones = Math.round((b - a) / 12);
  const joints = times(stones, (i) => {
    const angle = a + ((b - a) * i) / stones;
    return line(rim(0, angle), rim(1, angle));
  });
  const n = Math.round((b - a) * 0.74);
  const notches = times(n, (i) => {
    const angle = a + ((i + 0.5) / n) * (b - a);
    return line(rim(0.65, angle), rim(i % 5 === 0 ? 0.77 : 0.7, angle));
  });
  const mouldings = [0.055, 0.13, 0.22, 0.62, 0.79, 0.84, 0.93].map((v) => arc(v, a, b)).join('');
  return (
    <g key={String(built)} className={built && stage ? styles.develop : undefined}>
      <path
        d={face}
        fill={built ? paint('face') : '#082b40'}
        fillOpacity={built ? 1 : 0.6}
        stroke={built ? '#9cccd6' : '#82c6dc'}
        strokeWidth={built ? 1.4 : 1.65}
      />
      {built && (
        <>
          <path d={face} fill={paint('tooling')} opacity=".58" />
          <path d={face} fill={paint('slate')} />
          <path d={band(0.055, 0.13, a, b) + band(0.79, 0.84, a, b)} fill="#133b55" />
          <path d={band(0.13, 0.22, a, b) + band(0.93, 1, a, b)} fill={paint('polish')} />
          <path d={band(0.22, 0.265, a, b)} fill="#143d56" opacity=".7" />
        </>
      )}
      <g fill="none">
        <path
          d={mouldings}
          stroke={built ? '#a7d1d8' : '#78b4c6'}
          strokeWidth=".91"
          opacity={built ? 0.9 : 0.65}
        />
        <path d={notches} stroke={built ? '#0c3851' : '#9ad9e2'} strokeWidth="1.25" />
        <path
          d={joints + line(rim(0, b), rim(1, b))}
          stroke={built ? '#13364b' : '#8dc5d4'}
          strokeWidth={built ? 2 : 1}
        />
        <path d={arc(0, a, b)} stroke="#b1dce4" strokeWidth="1.65" />
      </g>
    </g>
  );
}

function GoldenLight({ id }: { id: string }) {
  return (
    <>
      <linearGradient id={`${id}-gold`} x1="6%" y1="0%" x2="85%" y2="100%">
        <stop stopColor="#fff5c9" />
        <stop offset=".25" stopColor="#e9b55b" />
        <stop offset=".49" stopColor="#ffe39b" />
        <stop offset=".78" stopColor="#c98a37" />
        <stop offset="1" stopColor="#ecc575" />
      </linearGradient>
      <linearGradient id={`${id}-sun`}>
        <stop stopColor="#ffd180" stopOpacity="0" />
        <stop offset=".19" stopColor="#ffd180" stopOpacity=".12" />
        <stop offset=".49" stopColor="#ffe6aa" stopOpacity=".27" />
        <stop offset=".77" stopColor="#ffd180" stopOpacity=".12" />
        <stop offset="1" stopColor="#ffc569" stopOpacity="0" />
      </linearGradient>
      <radialGradient
        id={`${id}-reflection`}
        cx="4"
        cy="-164"
        r="189"
        gradientUnits="userSpaceOnUse"
      >
        <stop stopColor="#fff1bc" />
        <stop offset=".34" stopColor="#f9cc7f" stopOpacity=".9" />
        <stop offset=".72" stopColor="#ffc275" stopOpacity=".42" />
        <stop offset="1" stopColor="#edaa55" stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${id}-bloom`}>
        <stop stopColor="#fff2b5" stopOpacity=".48" />
        <stop offset=".42" stopColor="#ffc064" stopOpacity=".18" />
        <stop offset="1" stopColor="#f3a448" stopOpacity="0" />
      </radialGradient>
    </>
  );
}

function Crown({ complete, paint }: { complete: boolean; paint: Paint }) {
  if (!complete) {
    return (
      <g strokeLinejoin="round">
        <path d={keyFace} fill="#06263b" fillOpacity=".79" stroke="#b3e4eb" strokeWidth="1.8" />
        <path
          d={band(0.095, 0.91, -10.2, 10.2)}
          fill="none"
          stroke="#7ab6ca"
          strokeDasharray="2.6 4"
          strokeWidth=".9"
        />
      </g>
    );
  }
  return (
    <g className={styles.settle}>
      <path d={keyFace} fill={paint('gold')} stroke="#ffedaf" strokeWidth="1.8" />
      <path d={keyFace} fill={paint('tooling')} opacity=".45" />
      <path d={keyFace} fill={paint('slate')} opacity=".48" />
      <path
        d={polygon(rim(1, -12), rim(0, -12), rim(0.09, -8.5), rim(0.91, -9.5))}
        fill="#fff1b7"
      />
      <path d={polygon(rim(1, 12), rim(0, 12), rim(0.09, 8.5), rim(0.91, 9.5))} fill="#a96c2d" />
      <path d={band(0, 0.07, -12, 12) + band(0.94, 1, -12, 12)} fill="#ffedac" />
      <path d={band(0.09, 0.91, -8.2, 8.2)} fill="none" stroke="#936126" strokeWidth=".95" />
      <path
        d={times(13, (i) =>
          line(
            rim(0.77, -7.5 + i * 1.25),
            rim(0.77 - 0.034 * (6 - Math.abs(6 - i)), -7.5 + i * 1.25)
          )
        )}
        fill="none"
        stroke="#a67337"
        strokeWidth=".85"
      />
      <path d="M-1-203l3 4v33l-3 9-1-9v-33Z" fill="#fff1af" stroke="#b8873e" strokeWidth=".8" />
    </g>
  );
}

export default function Keystone({ step, complete }: { step: number; complete: boolean }) {
  const id = `keystone-${useId()}`;
  const paint: Paint = (name) => `url(#${id}-${name})`;
  const stage = complete ? 3 : step;
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="100%"
      height="100%"
      viewBox="0 0 800 720"
      aria-hidden="true"
      focusable="false"
      className={styles.art}
    >
      <defs>
        <Gradients id={id} />
        {complete && <GoldenLight id={id} />}
      </defs>
      <g transform="matrix(1 .16 0 1 350 350)">
        <ellipse cx="22" cy="181" rx="283" ry="36" fill={paint('ground')} />
        <Drafting />
        {complete && (
          <g className={styles.illuminate}>
            <ellipse cx="-40" cy="194" rx="118" ry="22" fill={paint('bloom')} />
            <g transform="skewX(-11)">
              <path d="M-49-153 -10-150 66 202Q-18 221-91 199Z" fill={paint('sun')} />
              <path d="M-22-148 -14-144 22 200 -3 205Z" fill="#ffe2a0" opacity=".07" />
              <path d="M-38-146 -33-146 -55 205 -65 204Z" fill="#ffdd95" opacity=".08" />
            </g>
          </g>
        )}
        <Pier l={132} paint={paint} />
        <Pier l={-234} paint={paint} />
        {bays.map((bay) => (
          <Vault key={bay.a} bay={bay} built={stage >= bay.stage} paint={paint} />
        ))}
        {!complete ? (
          <g>
            <path d={section(-keyAngle)} fill={paint('reveal')} stroke="#84bdcc" strokeWidth="1" />
            <path d={section(-keyAngle)} fill={paint('tooling')} opacity=".75" />
            <path
              d={arc(1, -keyAngle, keyAngle, 1) + line(rim(1, keyAngle), rim(1, keyAngle, 1))}
              fill="none"
              stroke="#7bb6c7"
              strokeDasharray="4 4"
              strokeWidth=".95"
            />
          </g>
        ) : (
          <g className={styles.illuminate}>
            <ellipse cx="30" cy="-214" rx="114" ry="76" fill={paint('bloom')} />
            <path
              d={vault(1, -keyAngle, keyAngle)}
              fill={paint('gold')}
              stroke="#ffe0a2"
              strokeWidth="1.4"
            />
            <path d={vault(1, -keyAngle, keyAngle)} fill={paint('tooling')} opacity=".65" />
            <path
              d={arc(1, -12, 12, 0.09) + arc(1, -12, 12, 0.87)}
              fill="none"
              stroke="#fff1b9"
              strokeWidth="1.1"
            />
          </g>
        )}
        {bays.map((bay) => (
          <Archivolt key={bay.a} bay={bay} built={stage >= bay.stage} paint={paint} />
        ))}
        {complete && (
          <g className={styles.illuminate}>
            <path
              d={band(0, 0.056, -90, 90) + band(0.13, 0.18, -65, 68)}
              fill={paint('reflection')}
            />
            <path
              d={arc(0.22, -79, 74)}
              fill="none"
              stroke={paint('reflection')}
              strokeWidth="1.3"
            />
          </g>
        )}
        <Crown complete={complete} paint={paint} />
      </g>
    </svg>
  );
}
