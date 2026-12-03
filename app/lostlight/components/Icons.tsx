import type { CSSProperties, ReactNode } from 'react';
import { cn } from '@/utils/styles';
import { Dome, Earth, Flash, Glow, Loupe, P, Plate, Sparkle } from '../art/kit';

/**
 * The page's small icons: one for each step of "Key dates" (`TimelineIcon`),
 * one for each rule (`RuleIcon`) and one for each thing in the starter kit
 * (`KitIcon`). None is a stock icon.
 *
 * They are drawn in the page's flat hand (`art/kit.tsx`): one object, large,
 * on a rounded tile of one colour, in flat fills with no outlines. Each
 * shows what its own title says. Gold is only ever a flash, the finding of
 * one, or a prize. Each is drawn complete; where motion is welcome one part
 * runs a slow loop (`ll-pic-*` in lostlight.css), and a row plays from left
 * to right (`--n`). The few words are ones the object itself carries: a date
 * on a calendar page, "#" on a checksum tag, "</>" in a code window. The
 * text beside each says what it is, so they are hidden from assistive
 * technology.
 */

const INK = 'var(--ll-on-accent)';
const DISPLAY: CSSProperties = { fontFamily: 'var(--ll-display)' };
const LABEL: CSSProperties = { fontFamily: 'var(--ll-label)', letterSpacing: '0.08em' };

/** A part's turn in its icon's loop, and how far a part that pops into place travels. */
const turn = (i: number) => ({ '--i': i }) as CSSProperties;
const hop = (i: number, dy = 6) => ({ '--i': i, '--dy': `${dy}px` }) as CSSProperties;

/** The tile every icon sits on. `n` is the icon's place in its row. */
function Icon({
  n,
  tile,
  className,
  children,
}: {
  n: number;
  tile: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <svg
      viewBox="0 0 96 96"
      aria-hidden
      className={cn('block', className)}
      style={{ '--n': n } as CSSProperties}
    >
      <rect width={96} height={96} rx={26} fill={tile} />
      {children}
    </svg>
  );
}

/** A bar of text on a page or a screen. */
const Bar = ({
  x,
  y,
  w,
  fill = P.lilac,
  h = 4.5,
  opacity,
}: {
  x: number;
  y: number;
  w: number;
  fill?: string;
  h?: number;
  opacity?: number;
}) => <rect x={x} y={y} width={w} height={h} rx={h / 2} fill={fill} opacity={opacity} />;

/* Key dates ---------------------------------------------------------------- */

/** A calendar page showing the 15th of `month`: 54 wide, 54 tall from `x`, `y`. */
function Calendar({ x, y, month, band }: { x: number; y: number; month: string; band: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect y={3} width={54} height={51} rx={10} fill={P.cream} />
      <path d="M0 13Q0 3 10 3H44Q54 3 54 13V21H0Z" fill={band} />
      <rect x={8} width={6} height={10} rx={3} fill={P.pale} />
      <rect x={40} width={6} height={10} rx={3} fill={P.pale} />
      <text
        x={27}
        y={17}
        textAnchor="middle"
        fontSize={11}
        fontWeight={700}
        fill={P.white}
        style={LABEL}
      >
        {month}
      </text>
      <text
        x={27}
        y={46.5}
        textAnchor="middle"
        fontSize={26}
        fontWeight={800}
        fill={INK}
        style={DISPLAY}
      >
        15
      </text>
    </g>
  );
}

/** Entries open: the 15 October page with a flag run up over it. */
function EntriesOpen() {
  return (
    <>
      <rect x={60} y={8} width={4.5} height={34} rx={2.25} fill={P.pale} />
      <g className="ll-pic-hop" style={hop(0, 7)}>
        <path d="M64.5 9.5L87 18L64.5 26.5Z" fill={P.pink} />
      </g>
      <Calendar x={14} y={30} month="OCT" band={P.violet} />
    </>
  );
}

/** Entries close: the 15 January page, and a reviewer's note on it. */
function EntriesClose() {
  return (
    <>
      <Calendar x={8} y={9} month="JAN" band={P.indigo} />
      <g className="ll-pic-hop" style={hop(0, 6)}>
        <path
          d="M59 55H82Q90 55 90 63V74Q90 82 82 82H68L58 92V82Q50 82 50 74V63Q50 55 59 55Z"
          fill={P.violet}
        />
        <Bar x={58} y={62.5} w={24} fill={P.white} />
        <Bar x={58} y={70.5} w={16} fill={P.white} opacity={0.8} />
      </g>
    </>
  );
}

/** The work: a plate under a loupe that has found a flash, and its checksum tag. */
function TheWork() {
  return (
    <>
      <Plate x={10} y={13} w={54} seed={11} stars={9} />
      <g transform="rotate(9 73 21)">
        <rect x={59} y={9} width={28} height={23} rx={7.5} fill={P.cream} />
        <text
          x={73}
          y={27.5}
          textAnchor="middle"
          fontSize={19}
          fontWeight={800}
          fill={INK}
          style={DISPLAY}
        >
          #
        </text>
      </g>
      <Loupe x={57} y={59} r={18} rotate={-40}>
        <circle cx={57} cy={59} r={17} fill={P.night} />
        <g fill={P.white} opacity={0.7}>
          <circle cx={48} cy={52} r={1.3} />
          <circle cx={66} cy={66} r={1.1} />
          <circle cx={50} cy={68} r={0.9} />
          <circle cx={65} cy={50} r={0.9} />
        </g>
        <Flash x={57} y={59} r={3.6} className="ll-pic-pulse" />
      </Loupe>
    </>
  );
}

/** The winners chosen: a trophy cup with a star on it. */
function Winners() {
  return (
    <>
      <Glow x={48} y={40} r={46} tone="gold" opacity={0.75} />
      <path
        d="M30 26H22Q14 26 14 33Q14 44 30 45"
        fill="none"
        stroke={P.gold}
        strokeWidth={5.5}
        strokeLinecap="round"
      />
      <path
        d="M66 26H74Q82 26 82 33Q82 44 66 45"
        fill="none"
        stroke={P.goldDeep}
        strokeWidth={5.5}
        strokeLinecap="round"
      />
      <rect x={43.5} y={52} width={9} height={14} fill={P.goldDeep} />
      <path d="M28 20H68V32Q68 53 48 56Q28 53 28 32Z" fill={P.gold} />
      <path d="M52 20H68V32Q68 53 48 56Q52 40 52 20Z" fill={P.goldDeep} />
      <rect x={25} y={15} width={46} height={8} rx={4} fill={P.cream} />
      <rect x={33} y={64} width={30} height={9} rx={4} fill={P.gold} />
      <rect x={26} y={72} width={44} height={11} rx={5} fill={P.goldDeep} />
      <Sparkle x={41} y={37} r={9.5} fill={P.white} className="ll-pic-pulse" />
    </>
  );
}

const TIMELINE: { tile: string; draw: () => ReactNode }[] = [
  { tile: P.teal, draw: EntriesOpen },
  { tile: P.coral, draw: EntriesClose },
  { tile: P.blue, draw: TheWork },
  { tile: P.violet, draw: Winners },
];

/**
 * The picture for step `step` (0 to 3) of "Key dates": entries open on 15
 * October, they close on 15 January with a reviewer's feedback, the plates
 * are searched, and the winners are chosen.
 */
export function TimelineIcon({ step, className }: { step: number; className?: string }) {
  const at = Math.min(TIMELINE.length - 1, Math.max(0, step));
  const { tile, draw: Draw } = TIMELINE[at];
  return (
    <Icon n={at} tile={tile} className={className}>
      <Draw />
    </Icon>
  );
}

/* The rules ---------------------------------------------------------------- */

/** Old plates: a glass plate tabbed "<1957". */
function OldPlates() {
  return (
    <>
      <Plate x={16} y={8} w={64} seed={3} stars={12} />
      <Flash x={40} y={32} r={2.8} className="ll-pic-pulse" />
      <g className="ll-pic-hop" style={hop(0, 5)}>
        <rect x={19} y={59} width={58} height={25} rx={9} fill={P.cream} />
        <text
          x={48}
          y={77.5}
          textAnchor="middle"
          fontSize={15.5}
          fontWeight={800}
          fill={INK}
          style={DISPLAY}
        >
          {'<1957'}
        </text>
      </g>
    </>
  );
}

/** One of the people round the globe: a head with its hair, and shoulders. */
function Person({
  x,
  y,
  body,
  hair,
  i,
}: {
  x: number;
  y: number;
  body: string;
  hair: string;
  i: number;
}) {
  return (
    <g className="ll-pic-hop" style={hop(i, 5)}>
      <g transform={`translate(${x} ${y})`}>
        <path d="M-12 15V12Q-12 2 0 2Q12 2 12 12V15Z" fill={body} />
        <circle cy={-5} r={7} fill={P.cream} />
        <path d="M-7 -5.5A7 7 0 0 1 7 -5.5Q0 -9 -7 -5.5Z" fill={hair} />
      </g>
    </g>
  );
}

/** Open to everyone: the globe, and three different people round it. */
function Everyone() {
  return (
    <>
      <Earth id="ll-ico-rule-who-earth" x={48} y={55} r={20} shade="none" />
      <Person x={48} y={19} body={P.indigo} hair={P.night} i={0} />
      <Person x={18} y={66} body={P.violet} hair={P.magenta} i={1} />
      <Person x={78} y={66} body={P.teal} hair={P.indigo} i={2} />
    </>
  );
}

/** A clean slate: a blank slate, wiped, with a sparkle on it. */
function CleanSlate() {
  return (
    <>
      <rect x={13} y={19} width={70} height={56} rx={12} fill={P.cream} />
      <rect x={20} y={26} width={56} height={42} rx={6} fill={P.indigo} />
      <path
        d="M30 59Q44 37 67 50"
        fill="none"
        stroke={P.pale}
        strokeWidth={9}
        strokeLinecap="round"
        opacity={0.14}
      />
      <Sparkle x={59} y={40} r={10.5} className="ll-pic-pulse" style={turn(0)} />
      <Sparkle x={36} y={54} r={5.5} className="ll-pic-pulse" style={turn(2)} />
      <Sparkle x={69} y={58} r={3.2} className="ll-pic-pulse" style={turn(4)} />
    </>
  );
}

/** Method first: the plan, ticked and padlocked, in front of the plate it is for. */
function MethodFirst() {
  return (
    <>
      <g transform="rotate(8 66 32)">
        <Plate x={45} y={10} w={42} seed={9} stars={8} />
      </g>
      <rect x={11} y={24} width={46} height={60} rx={8} fill={P.cream} />
      {[35, 46, 57].map((y) => (
        <g key={y}>
          <circle cx={22} cy={y} r={4.4} fill={P.teal} />
          <path
            d={`M19.8 ${y}l1.7 1.8 3-3.4`}
            fill="none"
            stroke={P.white}
            strokeWidth={1.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <Bar x={30} y={y - 2.25} w={y === 57 ? 12 : 20} />
        </g>
      ))}
      <g className="ll-pic-hop" style={hop(0, -7)}>
        <path
          d="M45 66V60Q45 51.5 53 51.5Q61 51.5 61 60V66"
          fill="none"
          stroke={P.indigo}
          strokeWidth={5}
          strokeLinecap="round"
        />
      </g>
      <rect x={39} y={64} width={28} height={22} rx={6.5} fill={P.pink} />
      <circle cx={53} cy={73} r={2.8} fill={INK} />
      <rect x={51.7} y={73} width={2.6} height={7} rx={1.3} fill={INK} />
    </>
  );
}

/** Everything in the open: an open box, a list and code coming out of it. */
function InTheOpen() {
  return (
    <>
      <rect x={21} y={48} width={54} height={12} fill={P.night} />
      <g className="ll-pic-hop" style={hop(0, 9)}>
        <g transform="rotate(-9 36 36)">
          <rect x={24} y={14} width={25} height={42} rx={4.5} fill={P.cream} />
          <Bar x={28.5} y={21} w={16} h={3.6} />
          <Bar x={28.5} y={28} w={16} h={3.6} />
          <Bar x={28.5} y={35} w={10} h={3.6} />
        </g>
      </g>
      <g className="ll-pic-hop" style={hop(1, 9)}>
        <g transform="rotate(8 63 36)">
          <rect x={47} y={22} width={32} height={30} rx={6.5} fill={P.indigo} />
          <text
            x={63}
            y={41.5}
            textAnchor="middle"
            fontSize={13.5}
            fontWeight={800}
            fill={P.cyan}
            style={DISPLAY}
          >
            {'</>'}
          </text>
        </g>
      </g>
      <path d="M20 54H76V79Q76 85 70 85H26Q20 85 20 79Z" fill={P.violet} />
      <rect x={44} y={54} width={8} height={13} fill={P.lilac} />
      <g fill={P.lilac} stroke={P.lilac} strokeWidth={3} strokeLinejoin="round">
        <path d="M21.5 54H29L17 41H9.5Z" />
        <path d="M74.5 54H67L79 41H86.5Z" />
      </g>
    </>
  );
}

/** Stay respectful: two speech bubbles, and a heart where they meet. */
function Respect() {
  return (
    <>
      <path
        d="M19 14H47Q56 14 56 23V38Q56 47 47 47H26L15 56V47Q10 46 10 38V23Q10 14 19 14Z"
        fill={P.cream}
      />
      <Bar x={18} y={23} w={29} />
      <Bar x={18} y={31.5} w={19} />
      <path
        d="M49 49H77Q86 49 86 58V72Q86 81 77 81V90L66 81H49Q40 81 40 72V58Q40 49 49 49Z"
        fill={P.pale}
      />
      <Bar x={59} y={62.5} w={19} />
      <Bar x={49} y={70.5} w={29} />
      <circle cx={48} cy={48} r={13.5} fill={P.blue} />
      <g className="ll-pic-pulse">
        <path
          d="M48 57.5C35.5 48.5 37 38 43.2 38C46 38 48 40 48 42C48 40 50 38 52.8 38C59 38 60.5 48.5 48 57.5Z"
          fill={P.pink}
        />
      </g>
    </>
  );
}

const RULES: Record<string, { tile: string; draw: () => ReactNode }> = {
  plates: { tile: P.magenta, draw: OldPlates },
  who: { tile: P.coral, draw: Everyone },
  clean: { tile: P.teal, draw: CleanSlate },
  first: { tile: P.violet, draw: MethodFirst },
  open: { tile: P.pink, draw: InTheOpen },
  respect: { tile: P.blue, draw: Respect },
};
const RULE_IDS = Object.keys(RULES);

/** The icon for the rule `id` (`RULES` in content.ts). */
export function RuleIcon({ id, className }: { id: string; className?: string }) {
  const { tile, draw: Draw } = RULES[id] ?? RULES.plates;
  return (
    <Icon n={Math.max(0, RULE_IDS.indexOf(id))} tile={tile} className={className}>
      <Draw />
    </Icon>
  );
}

/* The starter kit ---------------------------------------------------------- */

/** The recommendations: an open book with a bookmark in it. */
function Recommendations() {
  return (
    <>
      <rect x={9} y={27} width={78} height={52} rx={7} fill={P.indigo} />
      <path d="M13 30Q31 22 48 31V75Q31 66 13 74Z" fill={P.cream} />
      <path d="M83 30Q65 22 48 31V75Q65 66 83 74Z" fill="#f0dca4" />
      <Bar x={19} y={38} w={22} h={3.8} />
      <Bar x={19} y={46} w={22} h={3.8} />
      <Bar x={19} y={54} w={15} h={3.8} />
      <Bar x={55} y={46} w={22} h={3.8} />
      <Bar x={55} y={54} w={22} h={3.8} />
      <g className="ll-pic-hop" style={hop(0, -8)}>
        <path d="M61 17H72V57L66.5 50.5L61 57Z" fill={P.pink} />
      </g>
    </>
  );
}

/** The detection pipeline: a code window that has caught a flash. */
function Pipeline() {
  return (
    <>
      <rect x={9} y={17} width={78} height={62} rx={11} fill={P.night} />
      <path d="M9 28Q9 17 20 17H76Q87 17 87 28V32H9Z" fill={P.indigo} />
      <circle cx={19} cy={24.5} r={2.7} fill={P.pink} />
      <circle cx={27.5} cy={24.5} r={2.7} fill={P.cream} />
      <circle cx={36} cy={24.5} r={2.7} fill={P.cyan} />
      <text
        x={31}
        y={63}
        textAnchor="middle"
        fontSize={19}
        fontWeight={800}
        fill={P.cyan}
        style={DISPLAY}
      >
        {'</>'}
      </text>
      <Flash x={67} y={56} r={3.8} className="ll-pic-pulse" />
      <circle
        className="ll-pic-draw"
        pathLength={1}
        cx={67}
        cy={56}
        r={11.5}
        fill="none"
        stroke={P.gold}
        strokeWidth={2.8}
      />
    </>
  );
}

/** The Earth-shadow code: the sun, the Earth, and the shadow it casts across an orbit. */
function EarthShadow() {
  return (
    <>
      <defs>
        <clipPath id="ll-ico-kit-shadow-tile">
          <rect width={96} height={96} rx={26} />
        </clipPath>
      </defs>
      <g clipPath="url(#ll-ico-kit-shadow-tile)">
        <circle cx={-8} cy={48} r={30} fill={P.cream} opacity={0.3} />
        <circle cx={-8} cy={48} r={21} fill={P.cream} />
        <path d="M52 32L100 38V58L52 64Z" fill={P.night} opacity={0.62} />
      </g>
      <path
        d="M17 36H23M19 48H25M17 60H23"
        fill="none"
        stroke={P.cream}
        strokeWidth={2.4}
        strokeLinecap="round"
        opacity={0.85}
      />
      <circle
        cx={52}
        cy={48}
        r={28}
        fill="none"
        stroke={P.pale}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeDasharray="1 5"
        opacity={0.75}
      />
      <Earth id="ll-ico-kit-shadow-earth" x={52} y={48} r={16.5} shade="right" />
      <Flash x={38} y={23.8} r={3} className="ll-pic-pulse" />
      <rect x={76.5} y={45.5} width={7} height={5} rx={1.5} fill={P.lilac} opacity={0.55} />
    </>
  );
}

/** The filtered sample: a funnel, and the few flashes it lets through onto a catalogue. */
function Sample() {
  return (
    <>
      <path d="M17 17H79L57 39V50H39V39Z" fill={P.indigo} />
      <rect x={13} y={10} width={70} height={9} rx={4.5} fill={P.violet} />
      <g fill={P.pale} opacity={0.75}>
        <circle cx={29} cy={25} r={2.3} />
        <circle cx={40} cy={29} r={2.3} />
        <circle cx={66} cy={25} r={2.3} />
        <circle cx={55} cy={34} r={2.3} />
      </g>
      <circle cx={51} cy={25} r={2.6} fill={P.gold} />
      <rect x={16} y={58} width={64} height={29} rx={8.5} fill={P.cream} />
      {[65.5, 72.5, 79.5].map((y, i) => (
        <g key={y}>
          <circle cx={25.5} cy={y} r={2.6} fill={P.gold} />
          <Bar x={32.5} y={y - 2} w={[38, 28, 33][i]} h={4} />
        </g>
      ))}
      <Flash x={48} y={53.5} r={3.2} className="ll-pic-pulse" />
    </>
  );
}

/** The Palomar plates: the dome, and one of its plates beside it. */
function PalomarPlates() {
  return (
    <>
      <Sparkle x={74} y={20} r={5} className="ll-pic-pulse" style={turn(1)} />
      <Sparkle x={14} y={30} r={3} opacity={0.8} />
      <Dome x={36} y={83} s={0.52} tilt={-24} />
      <g transform="rotate(7 71 64)">
        <Plate x={53} y={46} w={36} seed={17} stars={7} />
        <Flash x={73} y={61} r={2.4} className="ll-pic-pulse" />
      </g>
    </>
  );
}

/** The control sample, still to come: a sample's card, and its matched twin only sketched in. */
function ControlSample() {
  return (
    <>
      <rect x={10} y={19} width={35} height={58} rx={8.5} fill={P.cream} />
      <rect x={15.5} y={24.5} width={24} height={24} rx={4.5} fill={P.night} />
      <g fill={P.white} opacity={0.7}>
        <circle cx={21} cy={30} r={1.1} />
        <circle cx={34} cy={43} r={1} />
        <circle cx={22} cy={43} r={0.8} />
        <circle cx={35} cy={30} r={0.8} />
      </g>
      <Flash x={27.5} y={36.5} r={2.6} />
      <Bar x={15.5} y={55} w={24} />
      <Bar x={15.5} y={63.5} w={16} />
      <g className="ll-pic-blink">
        <rect
          x={51.2}
          y={20.2}
          width={33.6}
          height={55.6}
          rx={8}
          fill={P.white}
          fillOpacity={0.1}
          stroke={P.pale}
          strokeWidth={2.4}
          strokeLinecap="round"
          strokeDasharray="5 4.6"
        />
        <rect x={56.5} y={24.5} width={24} height={24} rx={4.5} fill={P.white} opacity={0.2} />
        <circle
          cx={68.5}
          cy={36.5}
          r={5}
          fill="none"
          stroke={P.pale}
          strokeWidth={1.8}
          strokeLinecap="round"
          strokeDasharray="2 3"
        />
        <Bar x={56.5} y={55} w={24} fill={P.pale} opacity={0.4} />
        <Bar x={56.5} y={63.5} w={16} fill={P.pale} opacity={0.4} />
      </g>
    </>
  );
}

const KIT: Record<string, { tile: string; draw: () => ReactNode }> = {
  read: { tile: P.coral, draw: Recommendations },
  pipeline: { tile: P.teal, draw: Pipeline },
  shadow: { tile: P.violet, draw: EarthShadow },
  sample: { tile: P.pink, draw: Sample },
  palomar: { tile: P.blue, draw: PalomarPlates },
  control: { tile: P.magenta, draw: ControlSample },
};
const KIT_IDS = Object.keys(KIT);

/** The icon for the starter kit's entry `id` (`KIT` in content.ts). */
export function KitIcon({ id, className }: { id: string; className?: string }) {
  const { tile, draw: Draw } = KIT[id] ?? KIT.read;
  return (
    <Icon n={Math.max(0, KIT_IDS.indexOf(id))} tile={tile} className={className}>
      <Draw />
    </Icon>
  );
}
