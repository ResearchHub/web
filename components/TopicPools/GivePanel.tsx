'use client';

import { useEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import type { TopicPool } from '@/types/topicPool';
import { cn } from '@/utils/styles';
import { formatUsd } from './format';
import { DISPLAY } from './look';
import { AmountChoice, PANEL, PANEL_BUTTON } from './PanelChoice';
import { usePoolCheckout } from './PoolCheckout';
import { inPotOrder, SourceBadge, SourceRows } from './Sources';

const AMOUNTS = [10, 25, 100, 500];
const SUGGESTED = 25;

/**
 * The blue panel on a pool's page. It does one thing, take a gift for the whole
 * topic. How the money works is told below it.
 */
export function GivePanel({ pool }: { readonly pool: TopicPool }) {
  const [amount, setAmount] = useState(0);
  const [showSources, setShowSources] = useState(false);
  const pay = usePoolCheckout();
  const { round, viewer, sources } = pool;
  const picked = amount > 0;

  const submit = () => {
    // Pressed before an amount: pick a common one, so the next step shows.
    if (!picked) return setAmount(SUGGESTED);
    pay({
      fundingPoolId: pool.fundingPoolId,
      amountUsd: amount,
      heading: 'Give to the pool',
      title: pool.name,
      note: 'It is shared between the questions people back when the round closes.',
      success: `Thank you. You gave ${formatUsd(amount)} to ${pool.name}.`,
      onPaid: () => setAmount(0),
    });
  };

  // The browser looks for #give before the pool has loaded, so go there once it has.
  const panelRef = useRef<HTMLElement>(null);
  useEffect(() => {
    if (window.location.hash === '#give') panelRef.current?.scrollIntoView();
  }, []);

  return (
    <section
      ref={panelRef}
      id="give"
      aria-label="Give to the pool"
      className={cn(PANEL, 'scroll-mt-20')}
    >
      <div>
        <p className={cn(DISPLAY, 'text-[56px] leading-none tabular-nums')}>
          {formatUsd(round.totalUsd)}
        </p>
        <p className="mt-2 text-[17px] font-medium">in the pool right now</p>
      </div>
      <div className="flex flex-col gap-2.5">
        {/* Starts over once a gift went through. */}
        <AmountChoice key={viewer.givenUsd} amounts={AMOUNTS} value={amount} onChange={setAmount} />
        <button
          type="button"
          onClick={submit}
          className={cn(PANEL_BUTTON.base, PANEL_BUTTON.filled)}
        >
          {picked ? `Give ${formatUsd(amount)} to the pool` : 'Give to the pool'}
        </button>
      </div>
      <p className="text-[16px] font-medium leading-6">
        {viewer.givenUsd > 0
          ? `Thank you. You gave ${formatUsd(viewer.givenUsd)}.`
          : 'Your money helps answer the questions people care about most.'}
      </p>
      <div className="border-t border-white/30 pt-3">
        <button
          type="button"
          aria-expanded={showSources}
          onClick={() => setShowSources(!showSources)}
          className="flex min-h-11 w-full items-center gap-3 text-left text-[16px] font-semibold"
        >
          <span className="flex-1">Who else gives</span>
          {!showSources && (
            <span className="flex">
              {inPotOrder(sources).map((source, index) => (
                <SourceBadge
                  key={source.label}
                  source={source}
                  className={cn('ring-2 ring-primary-500', index > 0 && '-ml-2')}
                />
              ))}
            </span>
          )}
          <ChevronDown
            className={cn('h-5 w-5 shrink-0 transition-transform', showSources && 'rotate-180')}
            aria-hidden
          />
        </button>
        {showSources && (
          <div className="mt-3">
            <SourceRows sources={sources} />
          </div>
        )}
      </div>
    </section>
  );
}
