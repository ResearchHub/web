'use client';

import { ArrowRight } from 'lucide-react';
import { cn } from '@/utils/styles';
import { AboutSection } from './AboutSection';
import { EndowmentSection } from './EndowmentSection';
import { FundedSection } from './FundedSection';
import { FundSection } from './FundSection';
import { Hero } from './Hero';
import { FOCUS, FRAME, useStartEarning } from './parts';

/**
 * ResearchCoin's landing page, in the quiet homepage's manner: the blue
 * square and the coin with what ResearchCoin is for, then the endowment
 * with its live figures, open RFPs to fund,
 * the scientists ResearchHub has funded, ResearchHub's record, and one closing line.
 */
export function TokenLanding() {
  const startEarning = useStartEarning();

  return (
    <div className="text-navy">
      <Hero />
      <EndowmentSection />
      <FundSection />
      <FundedSection />
      <AboutSection />

      {/* Closing */}
      <section className={cn(FRAME, 'flex flex-col items-center py-20 text-center tablet:py-32')}>
        <p className="max-w-[18ch] text-[36px] font-semibold leading-[1] tracking-[-0.04em] tablet:text-[56px]">
          Your holdings stay yours. The science is free.
        </p>
        <button
          type="button"
          onClick={startEarning}
          className={cn(
            'mt-10 flex h-14 items-center gap-3 bg-navy px-7 text-base font-semibold text-white transition-colors hover:bg-primary-700',
            FOCUS
          )}
        >
          Start earning
          <ArrowRight className="h-5 w-5" aria-hidden />
        </button>
      </section>
    </div>
  );
}
