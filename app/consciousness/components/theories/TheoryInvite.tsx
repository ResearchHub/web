'use client';

import { Plus } from 'lucide-react';
import { useRfpTabs } from '../RfpTabs';
import { Wrap } from '../Story';

/** On the call itself, after the theories so far: a way to add yours. */
export function TheoryInvite() {
  const { startTheory } = useRfpTabs();
  return (
    <section aria-labelledby="theory-invite-title" className="pb-24 tablet:pb-32">
      <Wrap>
        <div className="flex flex-col items-start gap-5 rounded-[20px] bg-[var(--o-ink2)] p-6 ring-1 ring-[color:var(--o-line)] tablet:flex-row tablet:items-center tablet:justify-between tablet:p-9">
          <div>
            <h2
              id="theory-invite-title"
              className="o-serif text-[clamp(24px,2.6vw,34px)] leading-tight"
            >
              What’s your theory of consciousness?
            </h2>
            <p className="mt-2 text-[16px] text-[var(--o-soft)]">
              Nobody has settled it. Add yours, and say how to test it.
            </p>
          </div>
          <button
            type="button"
            onClick={startTheory}
            className="o-btn o-btn-ink h-12 shrink-0 px-6 text-[15px]"
          >
            <Plus aria-hidden className="h-4 w-4" strokeWidth={2.2} />
            Add your theory
          </button>
        </div>
      </Wrap>
    </section>
  );
}
