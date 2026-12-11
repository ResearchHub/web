import { CalendarClock } from 'lucide-react';
import { AWARDS, AWARDS_NOTE, FUND_CEILING_USD, type Award } from '../data/content';
import { AwardCoins } from './Pictures';
import { PictureStage } from './PictureStage';

/** A whole-dollar amount as the call writes it: "US$15,000". */
export const usd = (amount: number) => `US$${amount.toLocaleString('en-US')}`;

/** One coin for every thousand dollars of an award's ceiling. */
const coinsOf = (award: Award) => Math.round(award.maxUsd / 1000);

/** The awards from the smallest to the largest, so the stacks climb from left to right. */
const BY_SIZE = [...AWARDS].sort((a, b) => a.maxUsd - b.maxUsd);

/**
 * The call's three awards in plain view, at the top of the list, from the
 * smallest to the largest: what each may be, drawn as a stack of coins (one
 * for every thousand dollars) that fills once, when the card first scrolls
 * into view, and when its public report is hoped for. Each card leads to
 * its item below. Under them, the fund's ceiling and what the ceilings mean.
 */
export function Awards() {
  return (
    <div className="mt-10 tablet:mt-14">
      <ul className="grid grid-cols-1 gap-3 min-[1000px]:grid-cols-3 min-[1000px]:gap-4">
        {BY_SIZE.map((award, i) => (
          <PictureStage
            key={award.n}
            as="li"
            seconds={5}
            delay={i * 0.35}
            once
            className="eb-reveal"
          >
            <a
              href={`#item-${award.n}`}
              className="flex h-full flex-col rounded-[20px] border border-[color:var(--eb-line)] bg-[var(--eb-ground-2)] p-5 transition-colors hover:border-[color:var(--eb-line-2)] tablet:p-7"
            >
              <span className="text-[15px] leading-snug text-[var(--eb-soft)]">{award.name}</span>
              <span className="mt-4 flex items-end justify-between gap-4">
                <span className="flex flex-col">
                  <span className="text-[14px] text-[var(--eb-mute)]">Up to</span>
                  <span className="mt-2 font-[family-name:var(--eb-label)] text-[34px] font-medium leading-none tracking-[-0.03em] min-[1000px]:text-[clamp(27px,2.7vw,38px)]">
                    {usd(award.maxUsd)}
                  </span>
                </span>
                {/* Side by side, the stacks keep one height so the three
                    figures sit on one line; where the cards are stacked
                    (phones and narrow tablets), each takes only the height of
                    its own coins. */}
                <span
                  className="relative w-[68px] shrink-0 overflow-hidden min-[1000px]:!h-[127px]"
                  style={{ height: Math.round((coinsOf(award) * 5.6 + 17) * 1.134) }}
                >
                  <AwardCoins
                    coins={coinsOf(award)}
                    className="absolute bottom-0 left-0 h-[127px] w-[68px]"
                  />
                </span>
              </span>
              <span className="mt-5 flex gap-2.5 border-t border-[color:var(--eb-line)] pt-4 text-[14px] leading-[1.5] text-[var(--eb-soft)]">
                <CalendarClock
                  aria-hidden
                  strokeWidth={2}
                  className="mt-[2px] h-4 w-4 shrink-0 text-[var(--eb-mark)]"
                />
                <span>
                  <span className="text-[var(--eb-text)]">Public report: </span>
                  {award.report}
                </span>
              </span>
            </a>
          </PictureStage>
        ))}
      </ul>

      <p className="eb-reveal mt-6 max-w-[46em] text-[15px] leading-[1.6] text-[var(--eb-soft)] tablet:mt-7">
        <span className="mr-1.5 font-[family-name:var(--eb-label)] text-[19px] font-medium leading-none tracking-[-0.02em] text-[var(--eb-text)]">
          {usd(FUND_CEILING_USD)}
        </span>
        in all, one coin above for every US$1,000. {AWARDS_NOTE}
      </p>
    </div>
  );
}
