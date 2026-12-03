import type { CSSProperties } from 'react';
import { formatUsd } from '@/components/RfpLanding/liveRfp';
import { cn } from '@/utils/styles';
import { Flash, Loupe, Medal, P, Plate, StarField } from '../art/kit';
import { OUTCOMES, PRIZES, PRIZES_HEAD, PRIZES_LEAD, PRIZE_NOTES } from '../data/content';
import { ApplyButton, FundButton } from './Actions';
import { Lead, Section, SectionHead } from './Parts';

/** How each place stands on the podium: second, first, third, left to right. */
const STANDS = [
  {
    prize: PRIZES[1],
    block: 'h-[104px] tablet:h-[168px]',
    face: 'bg-[#4a34b8]',
    top: 'bg-[#6a55d6]',
  },
  {
    prize: PRIZES[0],
    block: 'h-[150px] tablet:h-[236px]',
    face: 'bg-[var(--ll-violet)]',
    top: 'bg-[#9578ff]',
  },
  {
    prize: PRIZES[2],
    block: 'h-[70px] tablet:h-[116px]',
    face: 'bg-[#3b2a99]',
    top: 'bg-[#5745bb]',
  },
] as const;

/**
 * The winners' podium: three blocks, each with its medal, what it pays and
 * its place. The amounts are real text, so they read to everyone and scale
 * with the page.
 */
function Podium() {
  return (
    <div className="relative overflow-hidden rounded-[32px] bg-[linear-gradient(180deg,#2c1a7c_0%,#3a1f95_55%,#4a26a8_100%)] px-4 pt-9 tablet:rounded-[40px] tablet:px-14 tablet:pt-14">
      <svg
        aria-hidden
        viewBox="0 0 1200 520"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 h-full w-full"
      >
        <StarField seed={75} w={1200} h={420} n={46} sparkles={5} scale={1.3} />
      </svg>
      <div
        aria-hidden
        className="absolute left-1/2 top-[8%] h-[70%] w-[62%] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgb(var(--ll-accent-rgb)/0.28),rgb(var(--ll-accent-rgb)/0))]"
      />
      <ol className="relative mx-auto flex max-w-[880px] items-end gap-2.5 tablet:gap-5">
        {STANDS.map(({ prize, block, face, top }, i) => (
          <li key={prize.place} className="flex min-w-0 flex-1 flex-col items-center">
            <svg
              aria-hidden
              viewBox="-36 -2 72 100"
              className="ll-bob h-[72px] w-auto tablet:h-[108px]"
              style={{ '--d': `${i * 0.5}s`, '--dy': '-5px' } as CSSProperties}
            >
              <Medal x={0} y={0} place={prize.place} />
            </svg>
            <p
              className={cn(
                'll-display mt-3 text-[clamp(21px,4.6vw,54px)] leading-none tabular-nums',
                prize.place === 1 && 'text-[var(--ll-accent)]'
              )}
            >
              {formatUsd(prize.usd)}
            </p>
            <p className="ll-label mt-2 text-[11.5px] text-[var(--ll-soft)] tablet:text-[13px]">
              {prize.name}
            </p>
            <div
              aria-hidden
              className={cn(
                'll-podium-block mt-4 w-full overflow-hidden rounded-t-[18px] tablet:mt-5 tablet:rounded-t-[26px]',
                block,
                face
              )}
            >
              <div className={cn('h-3 tablet:h-4', top)} />
              <span className="ll-display block pt-2 text-center text-[clamp(40px,7vw,104px)] leading-none text-white/25 tablet:pt-4">
                {prize.place}
              </span>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** A small picture for each answer: a glint high over the Earth, or a speck on a plate. */
function OutcomePicture({ id }: { id: string }) {
  return (
    <svg viewBox="0 0 96 96" aria-hidden className="block h-[72px] w-[72px] shrink-0">
      {id === 'real' ? (
        <>
          <rect width={96} height={96} rx={26} fill={P.magenta} />
          <circle cx={48} cy={118} r={56} fill={P.sea} />
          <path
            d="M2 86Q48 70 94 86M48 62V96"
            fill="none"
            stroke={P.white}
            strokeWidth={1.6}
            opacity={0.25}
          />
          <circle
            cx={48}
            cy={118}
            r={61}
            fill="none"
            stroke={P.cyan}
            strokeWidth={2}
            opacity={0.45}
          />
          <rect
            x={34}
            y={26}
            width={28}
            height={16}
            rx={4}
            fill={P.pale}
            transform="rotate(-18 48 34)"
          />
          <Flash x={58} y={28} r={3.4} className="ll-pic-pulse" />
        </>
      ) : (
        <>
          <rect width={96} height={96} rx={26} fill={P.teal} />
          <Plate x={14} y={14} w={56} seed={12} stars={9} />
          <circle cx={40} cy={40} r={2.6} fill={P.pale} />
          <Loupe x={58} y={58} r={20} rotate={-45} handle={P.indigo} ring={P.pale} />
        </>
      )}
    </svg>
  );
}

/**
 * The prizes: the podium, what either answer would mean, how the prizes
 * work, and both buttons. The amounts are the call's (`PRIZES`). This is
 * where the page says, once, that a null result can win.
 */
export function Prizes() {
  return (
    <Section id="prizes" labelledBy="prizes-title">
      <SectionHead id="prizes-title" head={PRIZES_HEAD} />
      <Lead>{PRIZES_LEAD}</Lead>

      <div className="ll-reveal mt-10 tablet:mt-14">
        <Podium />
      </div>

      <ul className="mt-5 grid grid-cols-1 gap-5 tablet:grid-cols-2">
        {OUTCOMES.map((outcome) => (
          <li key={outcome.id} className="ll-reveal ll-card flex items-start gap-5 p-5 tablet:p-7">
            <OutcomePicture id={outcome.id} />
            <div>
              <h3 className="ll-display text-[22px] leading-[1.12] tablet:text-[25px]">
                {outcome.title}
              </h3>
              <p className="mt-1.5 text-[15.5px] leading-[1.55] text-[var(--ll-soft)]">
                {outcome.text}
              </p>
            </div>
          </li>
        ))}
      </ul>

      <ul className="mt-12 grid grid-cols-1 gap-x-8 gap-y-7 mobile:grid-cols-2 tablet:mt-16 lg:grid-cols-4">
        {PRIZE_NOTES.map((note) => (
          <li
            key={note.id}
            className="ll-reveal border-t-[3px] border-[color:var(--ll-violet)] pt-4"
          >
            <h3 className="ll-display text-[19px] leading-[1.15]">{note.title}</h3>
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
