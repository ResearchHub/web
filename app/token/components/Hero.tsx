'use client';

import { ArrowDown, ArrowRight, ArrowUpRight } from 'lucide-react';
import { cn } from '@/utils/styles';
import { USES } from './content';
import { Coin, FOCUS, FRAME, UseLink, useStartEarning } from './parts';

/**
 * The first screen: the blue square names ResearchCoin and starts earning;
 * beside it, the coin turns over what ResearchCoin is for.
 */
export function Hero() {
  const startEarning = useStartEarning();

  return (
    <section
      className={cn(
        FRAME,
        'grid items-center gap-10 pb-16 pt-24 tablet:pt-28',
        'right-sidebar:min-h-[100svh] right-sidebar:grid-cols-2 right-sidebar:gap-16 right-sidebar:pb-20'
      )}
    >
      <div
        className={cn(
          'flex min-h-[400px] w-full flex-col justify-between bg-primary-600 p-6 text-white tablet:p-10',
          'tablet:aspect-square tablet:min-h-0 tablet:max-w-[560px]',
          'justify-self-center right-sidebar:max-w-[min(560px,100svh-220px)] right-sidebar:justify-self-end'
        )}
      >
        <div>
          <h1 className="text-[44px] font-semibold leading-[0.95] tracking-[-0.04em] tablet:text-[64px]">
            Accelerate science with ResearchCoin.
          </h1>
        </div>
        <div>
          <p className="max-w-[28ch] text-lg leading-snug text-white/85 tablet:text-xl">
            The token of the scientific economy. Hold it to earn Funding Credits daily.
          </p>
          <button
            type="button"
            onClick={startEarning}
            className={cn(
              'mt-6 flex h-14 w-full items-center justify-between bg-white px-5 text-base font-semibold text-primary-700 transition-colors hover:bg-primary-50',
              FOCUS
            )}
          >
            Start earning
            <ArrowRight className="h-5 w-5" aria-hidden />
          </button>
        </div>
      </div>

      <div className="flex w-full flex-col items-center gap-8 justify-self-center tablet:max-w-[560px] right-sidebar:justify-self-start">
        <Coin fit={{ min: 180, max: 260, ratio: 0.5 }} />
        <div className="w-full">
          <p className="text-sm font-medium text-gray-500">Use ResearchCoin to</p>
          <ul className="mt-3 border-t border-gray-200">
            {USES.map((use) => {
              const Arrow = use.href.startsWith('#') ? ArrowDown : ArrowUpRight;
              return (
                <li key={use.title} className="border-b border-gray-200">
                  <UseLink
                    href={use.href}
                    className="group flex items-center gap-4 rounded-sm py-3.5 transition-colors hover:text-primary-700"
                  >
                    <use.icon className="h-6 w-6 shrink-0 text-primary-600" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-[17px] font-semibold leading-tight">
                        {use.title}
                      </span>
                      <span className="mt-0.5 block text-sm leading-snug text-gray-500">
                        {use.line}
                      </span>
                    </span>
                    <Arrow
                      className="h-5 w-5 shrink-0 text-gray-400 transition-transform group-hover:text-primary-700"
                      aria-hidden
                    />
                  </UseLink>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}
