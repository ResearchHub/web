import { formatUsd } from '@/components/RfpLanding/liveRfp';
import { cn } from '@/utils/styles';
import {
  OUTCOMES,
  PRIZES,
  PRIZES_HEAD,
  PRIZES_LEAD,
  PRIZE_NOTES,
  PRIZE_TOTAL_USD,
} from '../data/content';
import { ApplyButton, FundButton } from './Actions';
import { Lead, Section, SectionHead } from './Parts';
import { ACCENT, FAINT, Flash, INK, Stars } from './Pictures';

/** Second, first, third, left to right, each block a little shorter than first's. */
const STANDS = [
  { prize: PRIZES[1], height: 'h-[96px] tablet:h-[150px]', seed: 52 },
  { prize: PRIZES[0], height: 'h-[136px] tablet:h-[210px]', seed: 75 },
  { prize: PRIZES[2], height: 'h-[66px] tablet:h-[104px]', seed: 25 },
] as const;

/** A medal on its ribbon, in the page's line: first in amber, the others in ink. */
function Medal({ place }: { place: 1 | 2 | 3 }) {
  const first = place === 1;
  return (
    <svg viewBox="0 0 48 64" aria-hidden className="h-[52px] w-auto tablet:h-[68px]">
      <path d="M14 2L22 28M34 2L26 28" {...INK} strokeWidth={5} strokeOpacity={0.18} />
      <path d="M14 2L22 28M34 2L26 28" {...(first ? ACCENT : INK)} strokeWidth={1.6} />
      <circle
        cx={24}
        cy={42}
        r={17}
        {...(first ? ACCENT : INK)}
        strokeWidth={1.8}
        fill="var(--ll-ground)"
      />
      <circle cx={24} cy={42} r={12.5} {...FAINT} />
      <text
        x={24}
        y={48.5}
        textAnchor="middle"
        fontSize={18}
        fill={first ? 'var(--ll-accent)' : 'var(--ll-text)'}
        style={{ fontFamily: 'var(--ll-display)' }}
      >
        {place}
      </text>
    </svg>
  );
}

/**
 * The three prizes as a podium: a medal, the amount and the place over each
 * block, and each block a dark glass plate with its stars; first place's has
 * a flash on it. The amounts are real text, so they read to everyone.
 */
function Podium() {
  return (
    <div className="rounded-[20px] border border-[color:var(--ll-line)] bg-[var(--ll-ground-2)] px-4 pt-8 tablet:px-12 tablet:pt-12">
      <ol className="mx-auto flex max-w-[820px] items-end gap-2.5 tablet:gap-6">
        {STANDS.map(({ prize, height, seed }) => (
          <li key={prize.place} className="flex min-w-0 flex-1 flex-col items-center text-center">
            <Medal place={prize.place} />
            <p
              className={cn(
                'll-display mt-2 text-[clamp(26px,4.4vw,56px)] leading-none tabular-nums',
                prize.place === 1 && 'text-[var(--ll-accent)]'
              )}
            >
              {formatUsd(prize.usd)}
            </p>
            <p className="ll-label mt-2 text-[var(--ll-mute)]">{prize.name}</p>
            <div
              aria-hidden
              className={cn(
                'relative mt-4 w-full overflow-hidden rounded-t-[6px] bg-[var(--ll-text)] tablet:mt-6',
                height
              )}
            >
              <svg
                viewBox="0 0 200 210"
                preserveAspectRatio="xMidYMin slice"
                className="absolute inset-0 h-full w-full"
              >
                <Stars
                  seed={seed}
                  x={6}
                  y={6}
                  w={188}
                  h={198}
                  n={34}
                  scale={1.2}
                  fill="var(--ll-ground)"
                />
                {prize.place === 1 && (
                  <>
                    <Flash x={150} y={46} r={3.6} className="ll-pic-pulse" />
                    <circle cx={150} cy={46} r={13} {...ACCENT} strokeWidth={2} />
                  </>
                )}
              </svg>
              <span className="ll-display absolute inset-x-0 top-3 text-[clamp(34px,5vw,72px)] leading-none text-[var(--ll-ground)] opacity-40 tablet:top-5">
                {prize.place}
              </span>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** A small picture for each answer: a glint high over the Earth, or a speck on a plate under a loupe. */
function OutcomePicture({ id }: { id: string }) {
  return (
    <svg viewBox="0 0 96 80" aria-hidden className="block h-[64px] w-[76px] shrink-0">
      {id === 'real' ? (
        <>
          <rect x={2} y={2} width={92} height={76} rx={6} fill="var(--ll-text)" />
          <Stars seed={9} x={6} y={6} w={84} h={40} n={14} fill="var(--ll-ground)" />
          <path d="M2 70Q48 44 94 70V78H2Z" fill="var(--ll-ink-2)" fillOpacity={0.55} />
          <path
            d="M10 62Q48 38 86 62"
            fill="none"
            stroke="var(--ll-ground)"
            strokeOpacity={0.35}
            strokeDasharray="2 3"
          />
          <rect
            x={42}
            y={22}
            width={16}
            height={6}
            rx={1}
            fill="var(--ll-ground)"
            fillOpacity={0.8}
            transform="rotate(-20 50 25)"
          />
          <Flash x={58} y={21} r={2.6} className="ll-pic-pulse" />
        </>
      ) : (
        <>
          <rect x={4} y={6} width={62} height={62} rx={3} {...INK} fill="var(--ll-sheet)" />
          <Stars seed={14} x={10} y={12} w={50} h={50} n={22} />
          <circle cx={38} cy={36} r={1.6} fill="var(--ll-text)" fillOpacity={0.8} />
          <g transform="rotate(-40 60 54)">
            <rect x={56} y={64} width={8} height={16} rx={2} fill="var(--ll-ink-2)" />
          </g>
          <circle
            cx={46}
            cy={44}
            r={15}
            {...INK}
            strokeWidth={3}
            strokeOpacity={0.75}
            fill="var(--ll-ground)"
            fillOpacity={0.3}
          />
        </>
      )}
    </svg>
  );
}

/**
 * The prizes: the podium, what either answer would mean, how the prizes
 * work, and both buttons. The amounts are the call's (`PRIZES`). This is
 * where the page says that a null result can win.
 */
export function Prizes() {
  return (
    <Section id="prizes" labelledBy="prizes-title">
      <SectionHead id="prizes-title" head={PRIZES_HEAD} />
      <Lead>{PRIZES_LEAD}</Lead>

      <div className="ll-reveal mt-10 tablet:mt-14">
        <Podium />
        <p className="ll-label mt-3 text-right text-[var(--ll-mute)]">
          {formatUsd(PRIZE_TOTAL_USD)} in all
        </p>
      </div>

      <ul className="mt-8 grid grid-cols-1 gap-4 tablet:grid-cols-2 tablet:gap-6">
        {OUTCOMES.map((outcome) => (
          <li
            key={outcome.id}
            className="ll-reveal flex items-start gap-5 rounded-[20px] border border-[color:var(--ll-line)] p-5 tablet:p-6"
          >
            <OutcomePicture id={outcome.id} />
            <div>
              <h3 className="ll-display text-[25px] leading-[1.08] tablet:text-[28px]">
                {outcome.title}
              </h3>
              <p className="mt-1.5 text-[15px] leading-[1.55] text-[var(--ll-soft)]">
                {outcome.text}
              </p>
            </div>
          </li>
        ))}
      </ul>

      <ul className="mt-12 grid grid-cols-1 gap-x-8 gap-y-7 mobile:grid-cols-2 tablet:mt-16 lg:grid-cols-4">
        {PRIZE_NOTES.map((note) => (
          <li key={note.title} className="ll-reveal border-t border-[color:var(--ll-mark)] pt-4">
            <h3 className="ll-display text-[22px] leading-[1.1]">{note.title}</h3>
            <p className="mt-1.5 text-[14.5px] leading-[1.55] text-[var(--ll-soft)]">{note.text}</p>
          </li>
        ))}
      </ul>

      <div className="mt-10 flex flex-wrap gap-3 tablet:mt-12">
        <ApplyButton size="lg" />
        <FundButton size="lg" />
      </div>
    </Section>
  );
}
