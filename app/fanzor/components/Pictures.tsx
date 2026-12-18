import type { CSSProperties } from 'react';
import { cn } from '@/utils/styles';

const INK = 'var(--fz-sheet-ink)';
const PAPER = 'var(--fz-sheet)';
const BLUE = 'var(--fz-ink-2)';
const COPPER = 'var(--fz-accent)';
const mix = (a: string, b: string, amount: number) => `color-mix(in srgb, ${a} ${amount}%, ${b})`;
const EDGE = mix(BLUE, INK, 35);
const TONE = mix(BLUE, PAPER, 54);
const TINT = mix(BLUE, PAPER, 19);
const RUST = mix(COPPER, INK, 56);
const OUT = {
  stroke: EDGE,
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  fill: 'none',
} as const;
const FINE = { ...OUT, strokeWidth: 1.6, stroke: TONE } as const;
const GLINT = { ...OUT, strokeWidth: 1.35, stroke: PAPER, opacity: 0.75 } as const;
const FLASK = 'M26 9H38V23L52 46Q56 55 47 55H17Q8 55 12 46L26 23Z';

// The drawing without motion is the completed scene.
const act = (from: string, at?: [number, number]) => ({
  className: 'fz-pic-act',
  style: {
    '--from': from,
    ...(at ? { transformOrigin: `${at[0]}px ${at[1]}px` } : {}),
  } as CSSProperties,
});
const AFTER = { className: 'fz-pic-after' } as const;

// The same side light picks out the folds, the instruments and the paper edges.
function RibbonLight({ id, ink, shade }: { id: string; ink: string; shade: string }) {
  return (
    <linearGradient id={id} x1="0" y1="0" x2="0.35" y2="1">
      <stop stopColor={shade} />
      <stop offset=".17" stopColor={ink} />
      <stop offset=".34" stopColor={mix(ink, PAPER, 54)} />
      <stop offset=".52" stopColor={mix(ink, PAPER, 88)} />
      <stop offset="1" stopColor={shade} />
    </linearGradient>
  );
}

export function PictureDefs() {
  return (
    <svg aria-hidden width={0} height={0} className="absolute">
      <defs>
        <RibbonLight id="fz-blue" ink={BLUE} shade={EDGE} />
        <RibbonLight id="fz-copper" ink={COPPER} shade={RUST} />
        <linearGradient id="fz-front" x2="0" y2="1">
          <stop stopColor={TONE} />
          <stop offset=".2" stopColor={BLUE} />
          <stop offset=".55" stopColor={EDGE} />
          <stop offset="1" stopColor={TONE} />
        </linearGradient>
        <linearGradient id="fz-rear" x2="0" y2="1">
          <stop stopColor={TONE} />
          <stop offset=".5" stopColor={TINT} />
          <stop offset="1" stopColor={TONE} />
        </linearGradient>
        <linearGradient id="fz-steel" x2="1" y2="1">
          <stop stopColor={TONE} />
          <stop offset=".26" stopColor={PAPER} />
          <stop offset=".55" stopColor={TINT} />
          <stop offset="1" stopColor={TONE} />
        </linearGradient>
        <linearGradient id="fz-enamel" x2=".5" y2="1">
          <stop stopColor={mix(BLUE, PAPER, 72)} />
          <stop offset=".45" stopColor={BLUE} />
          <stop offset="1" stopColor={EDGE} />
        </linearGradient>
        <linearGradient id="fz-vermilion" x2=".5" y2="1">
          <stop stopColor={mix(COPPER, PAPER, 61)} />
          <stop offset=".62" stopColor={COPPER} />
          <stop offset="1" stopColor={RUST} />
        </linearGradient>
        <linearGradient id="fz-glass" x2=".3" y2="1">
          <stop stopColor={PAPER} stopOpacity=".66" />
          <stop offset=".55" stopColor={TINT} stopOpacity=".08" />
          <stop offset="1" stopColor={BLUE} stopOpacity=".24" />
        </linearGradient>
        <radialGradient id="fz-shadow">
          <stop stopColor={INK} stopOpacity=".2" />
          <stop offset="1" stopColor={INK} stopOpacity="0" />
        </radialGradient>
        <radialGradient id="fz-glow">
          <stop stopColor={PAPER} />
          <stop offset=".3" stopColor={COPPER} stopOpacity=".45" />
          <stop offset="1" stopColor={COPPER} stopOpacity="0" />
        </radialGradient>
        <clipPath id="fz-flask">
          <path d={FLASK} />
        </clipPath>
        <clipPath id="fz-lens">
          <circle r="35" />
        </clipPath>
        <g id="fz-dna">
          <Helix />
        </g>
        <g id="fz-fold">
          <Fold />
        </g>
        <g id="fz-partner">
          <Fold copper />
        </g>
      </defs>
    </svg>
  );
}
const METAL = 'url(#fz-steel)';
const DEEP = 'url(#fz-enamel)';
const WARM = 'url(#fz-vermilion)';

const Floor = ({ x = 64, y = 74, w = 78 }: { x?: number; y?: number; w?: number }) => (
  <ellipse stroke="none" cx={x} cy={y} rx={w / 2} ry={w * 0.065} fill="url(#fz-shadow)" />
);

// Each half-turn goes behind the rungs on one side and passes in front
// on the other. Keep all the crossings in one definition, including in the lens.
function Helix() {
  const turn = 'c10 0 14 6 24 17s14 17 24 17';
  const centers = [-96, -48, 0, 48, 96];
  const front = 'M-24 -17' + turn;
  const turns = centers.map((x) => 'M' + (x - 24) + ' -17' + turn).join('');
  // One continuous outline keeps the ends of adjacent arcs from showing
  // through one another. Only the front strand crosses above its partner.
  return (
    <g {...OUT}>
      {Array.from({ length: 30 }, (_, i) => {
        const x = (i - 14.5) * 8;
        const y = 16 * Math.abs(Math.sin((x * Math.PI) / 48));
        return (
          <path
            key={i}
            d={`M${x - 1.4} ${-y}l2.8 ${y * 2}`}
            stroke={mix(BLUE, INK, 66)}
            strokeWidth={3.4}
          />
        );
      })}
      <path d={turns} strokeWidth={10} />
      <g transform="scale(1 -1)">
        <path d={turns} strokeWidth={10} />
        <path d={turns} strokeWidth={7} stroke="url(#fz-rear)" />
      </g>
      {centers.map((x) => (
        <g key={x} transform={`translate(${x} 0)`}>
          <path
            d={front}
            strokeWidth={10}
            strokeDasharray="23 50"
            strokeDashoffset="-18"
            strokeLinecap="butt"
          />
          <path d={front} strokeWidth={7} stroke="url(#fz-front)" />
          <path d={front} transform="translate(0 -1.8)" {...GLINT} opacity=".45" />
        </g>
      ))}
    </g>
  );
}

// Protein ribbon notation. The dark return turns are behind the wide
// faces of the helix. The ends narrow into the loops of the same strand.
function Ribbon({ copper = false }: { copper?: boolean }) {
  const edge = copper ? RUST : EDGE;
  const pigment = copper ? COPPER : BLUE;
  const silk = copper ? 'url(#fz-copper)' : 'url(#fz-blue)';
  return (
    <g {...OUT} stroke={edge} strokeWidth={1.4}>
      <path
        d="M-14 -17C-14 -12 14 -23 14 -16V-7C14 -15 -14 0 -14 -8Z M-14 5C-14 10 14 -1 14 6V15C14 7 -14 22 -14 14Z"
        fill={mix(edge, pigment, 40)}
      />
      <path
        d="M-14 -17C-14 -21 -4 -24 9 -30L13 -26C9 -20 -14 -14 -14 -8Z
            M-14 5C-14 -3 14 -8 14 -16V-7C14 1 -14 7 -14 14Z
            M-11 26C-10 20 14 13 14 6V15C14 21 -4 25 -8 30Z"
        fill={silk}
      />
      <path d="M-11 -17L6 -25M-11 5C-10 2 8 -5 10 -8M-7 25L10 14" {...GLINT} opacity=".6" />
    </g>
  );
}

function Fold({ copper = false }: { copper?: boolean }) {
  const edge = copper ? RUST : EDGE;
  const pigment = copper ? COPPER : BLUE;
  const silk = copper ? 'url(#fz-copper)' : 'url(#fz-blue)';
  const turns = copper
    ? 'M-43 0C-31 1 -40 -29 -20 -28S-15 -8 4 -19Q24 -43 38 -21M-29 15C-28 35 -4 34 -7 19Q-9 12 10 10'
    : 'M42 0 C31 1 38 30 16 30 Q2 30 2 20 M2 -23C6 -38 34 -35 29 -12 M-19 17C-19 35 -46 36 -45 15 M-11 -25 C-10 -39 -35 -34 -36 -19';
  return (
    <g {...OUT} stroke={edge} strokeWidth={1.5}>
      <path d={turns} strokeWidth={5.5} />
      <path d={turns} strokeWidth={3} stroke={pigment} />
      {copper ? (
        <>
          <g transform="translate(16 1) rotate(25) scale(1.08 1.05)">
            <Ribbon copper />
          </g>
          <path d="M-34 14 Q-38 -5 -9 -19L-13 -23L7 -22L-3 -6L-5 -11Q-26 2 -23 17Z" fill={silk} />
        </>
      ) : (
        <>
          <path d="M-22 17 Q-8 3 -5 -12 L-9 -14 L3 -27 L9 -10 L5 -11 Q2 8 -15 23Z" fill={silk} />
          <path d="M21 -21 Q23 -7 6 10 L2 6 L-3 24 L15 19 L12 16 Q32 -2 30 -17Z" fill={silk} />
          <g transform="translate(-29 -5) rotate(19) scale(.91 .9)">
            <Ribbon />
          </g>
        </>
      )}
    </g>
  );
}

// The connection is a question. Light picks out the join without depicting
// a break in the DNA or a confirmed change to it.
function Fusion() {
  const link = 'M-14 2 C-2 4 -3 -2 12 0';
  return (
    <>
      <Floor x={140} w={190} y={113} />
      <g transform="translate(140 59) rotate(-10)">
        <g {...AFTER}>
          <circle r={32} fill="url(#fz-glow)" />
          <path d={link} {...OUT} strokeWidth={5.6} stroke={RUST} />

          <path
            d="M-8 -15L-12 -22M0 -17V-28M8 -15L12 -22"
            {...OUT}
            stroke={COPPER}
            strokeWidth={2.8}
          />
        </g>
        <g {...act('translate(-16px, -4px) rotate(-5deg)')}>
          <use href="#fz-fold" transform="translate(-59 -5) rotate(9) scale(1.09)" />
        </g>
        <g {...act('translate(18px, 4px) rotate(6deg)')}>
          <use href="#fz-partner" transform="translate(54 7) rotate(9) scale(.98)" />
        </g>
        <path {...AFTER} d={link} {...OUT} strokeWidth={3.1} stroke={COPPER} />
      </g>
    </>
  );
}
// The guide slides across the close-up, then settles over the highlighted span.
// Both rows use the same positions so they line up at every scale.
function Guide() {
  const back = 'M22 99 C48 99 51 59 83 59 H197 C229 59 232 99 258 99';
  const front = 'M22 59 C48 59 51 99 83 99 H197 C229 99 232 59 258 59';
  const guide = 'M121 32C93 18 81 60 110 60H171Q190 60 184 37';
  const rungs = 'M26 60L29 98M36 63L39 93M46 72L48 86M60 75L63 88M72 61L75 96M84 60L87 98';
  const positions = [104, 116, 128, 140, 152, 164, 176];
  return (
    <g {...OUT}>
      <rect
        x={92}
        y={52}
        width={96}
        height={53}
        rx={12}
        fill={mix(COPPER, PAPER, 10)}
        stroke={COPPER}
        strokeWidth={1.3}
        strokeDasharray="2 4"
        opacity=".58"
      />
      <g stroke={BLUE} strokeWidth={4.8}>
        <path d={rungs} />
        <path d={rungs} transform="translate(280 0) scale(-1 1)" />
      </g>
      <path d={back} strokeWidth={11} />
      <path d={back} stroke="url(#fz-rear)" strokeWidth={7.5} />
      {positions.map((x) => (
        <g key={x} transform={`translate(${x} 0)`}>
          <path d="M-4 97V82Q-4 79 -1 79H1Q4 79 4 82V97Z" strokeWidth={1.5} fill={DEEP} />
          <path d="M-1.6 83V94" {...GLINT} strokeWidth={1.5} opacity=".5" />
        </g>
      ))}
      <path d={front} strokeWidth={11} />
      <path d={front} stroke="url(#fz-front)" strokeWidth={7.5} />
      <path d={front} transform="translate(0 -2)" {...GLINT} strokeWidth={1.4} opacity=".45" />
      <g className="fz-guide">
        <use href="#fz-fold" transform="translate(141 31) rotate(-4) scale(.675)" />
        {positions.map((x) => (
          <g key={x} transform={`translate(${x} 0)`}>
            <path
              d="M-4 60V71Q-4 74 -1 74H1Q4 74 4 71V60Z"
              stroke={RUST}
              strokeWidth={1.5}
              fill={WARM}
            />
            <path d="M-1.6 63V70" {...GLINT} strokeWidth={1.5} opacity=".7" />
          </g>
        ))}
        <path d={guide} stroke={RUST} strokeWidth={8.4} />
        <path d={guide} stroke={COPPER} strokeWidth={5.4} />
        <path d="M101 39Q96 57 111 58H168" {...GLINT} strokeWidth={1.2} opacity=".58" />
      </g>
      <g {...AFTER} stroke={COPPER}>
        <path d="M104 76.5H176" strokeDasharray=".2 11.8" />
        <path d="M99 108V114H181V108" />
      </g>
    </g>
  );
}

function InspectSite() {
  // The inverse translation inside the lens keeps the magnified copy aligned
  // with the strand while the lens travels across it.
  return (
    <g transform="translate(138 58) rotate(-10)">
      <use href="#fz-dna" />
      <g {...act('translate(-61px,0px)')}>
        <g clipPath="url(#fz-lens)">
          <circle r={36} fill={PAPER} />
          <g transform="scale(1.58)">
            <g {...act('translate(61px,0px)')}>
              <use href="#fz-dna" />
              <g {...AFTER}>
                <circle r={19} fill="url(#fz-glow)" />
                <circle
                  r="12.2"
                  {...OUT}
                  stroke={COPPER}
                  strokeWidth=".9"
                  strokeDasharray="1 2.5"
                />
                <circle r={5.2} fill={WARM} stroke={PAPER} strokeWidth="1.4" />
              </g>
            </g>
          </g>
          <circle r="35" fill="url(#fz-glass)" />
          <path d="M-27 -7Q-24 -20 -11 -26M-5 -28L0 -28" {...GLINT} strokeWidth={3.5} />
        </g>
        <g transform="rotate(40)" {...OUT}>
          <rect x="34" y="-6" width="17" height="12" rx="2" fill={METAL} />
          <rect x="46" y="-8" width="41" height="16" rx="7" fill={DEEP} />
          <path d="M54 -4H78" {...GLINT} />
          <path d="M52 -7V7" stroke={TONE} strokeWidth="2" />
        </g>
        <circle r={36} {...OUT} strokeWidth="8" />
        <circle r={36} {...OUT} strokeWidth="4.8" stroke={METAL} />
        <path d="M-38 0A38 38 0 0 1 0 -38" {...GLINT} />
      </g>
    </g>
  );
}

export function ItemPicture({ n }: { n: number }) {
  return (
    <svg viewBox="0 0 280 124" className="block h-auto w-full" aria-hidden>
      <g fill="none" stroke={BLUE} opacity=".24" strokeWidth=".7">
        <circle cx={140} cy={62} r={56} strokeDasharray="1 4" />
        <path d="M5 11V5H11M269 5H275V11M275 113V119H269M11 119H5V113" />
      </g>
      {n === 1 ? <Fusion /> : n === 2 ? <Guide /> : <InspectSite />}
    </svg>
  );
}

// Research overview
function Registration() {
  return (
    <g {...OUT}>
      <Floor />
      <rect x="39" y="10" width="50" height="61" rx="6" fill={DEEP} />
      <rect x="44" y="15" width="40" height="50" rx="2" fill={TINT} strokeWidth="1.3" />
      <path d="M44 15H84V53L75 62H44Z" fill={PAPER} strokeWidth="1.4" />
      <path d="M75 62V53H84" fill={TINT} strokeWidth="1.4" />
      <path d="M53 12H58A6 6 0 0 1 70 12H75V20H53Z" fill={METAL} />
      <circle cx={64} cy={12} r={2} stroke="none" fill={EDGE} />
      <path d="M51 28H69" stroke={BLUE} strokeWidth="3" />
      <path d="M51 35H75M51 41H64" {...FINE} />
      <path
        d="M54 50L60 56L77 38"
        pathLength={1}
        className="fz-pic-draw"
        stroke={COPPER}
        strokeWidth={4.5}
      />
    </g>
  );
}

function Microscope() {
  return (
    <g {...OUT}>
      <Floor w={92} />
      <path d="M63 23C99 21 102 60 69 67L65 57C85 52 87 35 63 33Z" fill={DEEP} />
      <path d="M81 28Q96 41 84 55" {...GLINT} />
      <path d="M45 51H75V56H45Z" fill={BLUE} />
      <path d="M53 56H64L68 65H49Z" fill={METAL} />
      <g {...act('translate(2px, -3px)')}>
        <g transform="translate(62 27) rotate(31)">
          <rect x="-5" y="-19" width="10" height="41" rx="2" fill={METAL} />
          <rect x="-8" y="-20" width="16" height="6" rx="2" fill={DEEP} />
          <rect x="-9" y="-12" width="18" height="27" rx="3" fill={DEEP} />
          <path d="M-5 -8V10" {...GLINT} />
          <path d="M-8 10H8" stroke={TONE} />
        </g>
      </g>
      <circle cx={70} cy={29} r={8} fill={METAL} />
      <circle cx={70} cy={29} r={4.2} fill={WARM} stroke={RUST} strokeWidth={1.3} />
      <g {...AFTER}>
        <circle cx={50} cy={48} r={11} fill="url(#fz-glow)" stroke="none" />
        <path d="M45 48H57" stroke={COPPER} strokeWidth="3" />
      </g>
      <path d="M35 70Q35 62 43 62H83Q91 62 91 70Z" fill={DEEP} />
      <path d="M42 65H83" {...GLINT} />
    </g>
  );
}

function Cut() {
  return (
    <g>
      <Floor w={84} />
      <use href="#fz-dna" transform="translate(64 47) scale(.43 .58)" />
      <g transform="translate(64 34)" {...OUT}>
        {[-1, 1].map((side) => (
          <g key={side} transform={`scale(${side} 1)`}>
            <g {...act('rotate(-22deg)')}>
              <path d="M-6 -11L4 0V29Q-3 22 -3 3L-10 -8Z" fill={METAL} />
              <circle cx="-13" cy="-17" r="9" stroke={RUST} strokeWidth="6" />
              <circle cx="-13" cy="-17" r="9" stroke={WARM} strokeWidth="3.5" />
              <path d="M-20 -19Q-18 -24 -13 -24" {...GLINT} />
            </g>
          </g>
        ))}
        <circle r="4" fill={METAL} />
        <circle r="1.6" fill={EDGE} stroke="none" />
        <path d="M-10 24L-16 30M0 32V38M10 24L16 30" {...AFTER} stroke={COPPER} strokeWidth={2.6} />
      </g>
    </g>
  );
}

function Publish() {
  return (
    <g {...OUT}>
      <Floor w={98} />
      <path d="M21 18H107V65H73Q64 71 55 65H21Z" fill={DEEP} />
      <path d="M34 60V73L39 69L44 73V60" fill={WARM} stroke={RUST} />
      {[-1, 1].map((side) => (
        <g key={side} transform={`translate(64 0) scale(${side} 1)`}>
          <path d="M0 23Q12 10 39 16V60Q17 58 0 64Z" fill={TINT} strokeWidth="1.6" />
          <path d="M0 21Q14 9 36 12V56Q15 54 0 64Z" fill={PAPER} />
          <path d="M1 22Q4 19 8 18V59L1 63Z" fill={TINT} stroke="none" />
          <path d="M10 26Q18 22 29 22M10 33Q18 29 29 29M10 40Q18 36 29 36" {...FINE} />
        </g>
      ))}
      <path
        d="M74 49Q77 42 80 48T86 47T92 47"
        pathLength={1}
        className="fz-pic-draw"
        stroke={COPPER}
        strokeWidth="2.7"
      />
      <g {...act('translate(-18px, 2px) rotate(-7deg)', [92, 47])}>
        <g transform="translate(92 47) rotate(31)">
          <path d="M0 1L-5 -10L0 -19L5 -10Z" fill={METAL} strokeWidth="1.6" />
          <path d="M0 -2V-8" strokeWidth="1.4" />
          <rect x="-5" y="-46" width="10" height="33" rx="4" fill={WARM} stroke={RUST} />
          <path d="M-2 -41V-21" {...GLINT} />
          <rect x="-6" y="-17" width="12" height="4" rx="1" fill={METAL} strokeWidth="1.5" />
        </g>
      </g>
    </g>
  );
}
export function IdeaIcon({ id }: { id: string }) {
  const pictures: Record<string, React.ReactNode> = {
    protocol: <Registration />,
    protein: <Microscope />,
    cut: <Cut />,
    report: <Publish />,
  };
  return (
    <svg viewBox="0 0 128 80" aria-hidden className="fz-seq block">
      {pictures[id]}
    </svg>
  );
}

// The application timeline
function Submit() {
  return (
    <g {...OUT}>
      <Floor x={31} y={58} w={53} />
      <g {...act('translate(0px,5px)')}>
        <rect
          x="11"
          y="10"
          width="32"
          height="43"
          rx="3"
          fill={DEEP}
          transform="rotate(-9 27 31)"
        />
        <path d="M16 6H39L49 16V51H16Z" fill={PAPER} />
        <path d="M39 6V16H49" fill={TINT} />
        <path d="M23 18H32" stroke={BLUE} strokeWidth="3" />
        <path d="M23 25H41M23 31H37M23 37H31" {...FINE} />
      </g>
      <g {...act('translate(0px,8px)')}>
        <circle cx={46} cy={40} r="13" fill={WARM} stroke={RUST} />
        <path d="M46 47V33M40 39L46 33L52 39" stroke={PAPER} strokeWidth="2.8" />
      </g>
    </g>
  );
}

function Review() {
  return (
    <g {...OUT}>
      <Floor x={32} y={59} w={46} />
      <path d="M28 53L30 12H34L36 53Z" fill={METAL} />
      <path d="M18 56Q18 49 25 49H39Q46 49 46 56Z" fill={DEEP} />
      <path d="M23 52H41" {...GLINT} />
      <g {...act('rotate(-10deg)', [32, 14])}>
        <path d="M10 10L54 18" strokeWidth="5.5" />
        <path d="M10 10L54 18" strokeWidth="2" stroke={TONE} />
      </g>
      <circle cx={32} cy={14} r={5} fill={WARM} />
      {[-1, 1].map((side) => (
        <g key={side} transform={`translate(${32 + 22 * side} ${14 + 4 * side})`}>
          <g {...act(`translateY(${-4 * side}px)`)}>
            <path d="M-8 21L0 0L8 21" strokeWidth="1.45" />
            <circle r="2.7" fill={METAL} strokeWidth="1.4" />
            {side === 1 && (
              <g {...AFTER}>
                <g {...act('translateY(-10px)')}>
                  <rect x="-4" y="12" width="8" height="9" rx="1" fill={PAPER} strokeWidth="1.5" />
                  <path d="M-2 16H2" stroke={COPPER} strokeWidth="1.4" />
                </g>
              </g>
            )}
            <path d="M-9 21H9C8 30 -8 30 -9 21Z" fill={DEEP} strokeWidth="1.6" />
            <path d="M-6 23H6" {...GLINT} />
          </g>
        </g>
      ))}
    </g>
  );
}

function Decision() {
  return (
    <g {...OUT}>
      <Floor x={32} y={58} w={56} />
      <rect x="7" y="12" width="44" height="41" rx="5" fill={TONE} />
      <rect x="7" y="10" width="44" height="40" rx="5" fill={PAPER} />
      <path d="M7 22V15Q7 10 12 10H46Q51 10 51 15V22Z" fill={DEEP} />
      <path d="M17 6V15M41 6V15" strokeWidth="5" />
      <path d="M17 6V15M41 6V15" stroke={TINT} strokeWidth={1.6} />
      <path d="M15 30H41M15 39H30" strokeDasharray="3 6" stroke={TONE} strokeWidth="4" />
      <g {...AFTER}>
        <g {...act('translate(3px, -8px) scale(.68)', [46, 43])}>
          <circle cx="46" cy="43" r="13" fill={WARM} stroke={RUST} />
          <path d="M39 43L44 48L53 38" stroke={PAPER} strokeWidth={3.2} />
        </g>
      </g>
    </g>
  );
}

function Funding() {
  return (
    <g {...OUT}>
      <Floor x={32} y={58} w={53} />
      <path d={FLASK} fill={PAPER} />
      <g clipPath="url(#fz-flask)" stroke="none">
        <g {...act('translateY(18px)')}>
          <path d="M7 35Q19 31 32 35T57 35V58H7Z" fill={DEEP} />
          <path d="M7 35Q19 31 32 35T57 35" {...GLINT} stroke={TONE} strokeWidth={2.5} />
        </g>
        <path d={FLASK} fill="url(#fz-glass)" />
      </g>
      <path d="M28 28L17 48" stroke={PAPER} strokeWidth={3.4} opacity=".8" />
      <path d="M39 29H35M43 36H37" {...OUT} strokeWidth={1.6} />
      <path d="M47 43H43M49 49H42" {...GLINT} strokeWidth={1.8} />
      <path d={FLASK} />
      <rect x="23" y="6" width="18" height="6" rx="2" fill={METAL} />
    </g>
  );
}

export function TimelineIcon({ step, className }: { step: number; className?: string }) {
  const Picture = [Submit, Review, Decision, Funding][step] ?? Funding;
  return (
    <svg
      viewBox="0 0 64 64"
      aria-hidden
      style={{ '--n': step } as CSSProperties}
      className={cn('fz-seq fz-timeline-icon block', className)}
    >
      <Picture />
    </svg>
  );
}
