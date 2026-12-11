'use client';

import { useEffect, useId, useRef, useState, type ChangeEvent } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { cn } from '@/utils/styles';

/** The amounts offered in one tap; any other is typed. */
export const PANEL_PRESET_AMOUNTS_USD = [50, 250, 1000, 5000] as const;

interface PanelAmountPickerProps {
  /** The amount as typed, with thousands separators; empty when there is none. */
  value: string;
  amountUsd: number;
  onChange: (e: ChangeEvent<HTMLInputElement>) => void;
  selectedPreset: number | null;
  onPresetSelect: (amountUsd: number) => void;
  error?: string;
  disabled?: boolean;
  /** The largest amount that can be given; presets over it are left out. */
  maxAmountUsd?: number;
  /** What is left to raise, offered as one tap; presets at or over it are left out. */
  fullAmountUsd?: number;
  /** The fundraise's progress, for the line under the amount. Left out where there is no goal. */
  goal?: {
    currentUsd: number;
    goalUsd: number;
    /** How many have funded it so far, when known. */
    funderCount?: number;
  };
  /** Award proposals: the amount is a prize, not funding. */
  isAward?: boolean;
}

const formatWholeUsd = (usd: number) =>
  `$${usd.toLocaleString('en-US', { maximumFractionDigits: 0 })}`;

/** "2%", or "under 1%" for a sliver, so a small gift never reads as nothing. */
function formatShare(share: number): string {
  if (share > 0 && share < 0.01) return 'under 1%';
  return `${Math.round(share * 100)}%`;
}

/** What the amount does for the goal, said in one line. */
function impactLine(amountUsd: number, goal: NonNullable<PanelAmountPickerProps['goal']>) {
  const remainingUsd = Math.max(0, goal.goalUsd - goal.currentUsd);
  const goalText = `the ${formatWholeUsd(goal.goalUsd)} goal`;
  if (amountUsd <= 0) return `${formatWholeUsd(remainingUsd)} to go to ${goalText}.`;
  if (amountUsd >= remainingUsd) return `You'd fully fund it: ${goalText} is met.`;
  const share = formatShare(amountUsd / goal.goalUsd);
  if (goal.funderCount === 0) {
    return `You'd be the first funder. ${formatWholeUsd(amountUsd)} is ${share} of ${goalText}.`;
  }
  const after = formatShare((goal.currentUsd + amountUsd) / goal.goalUsd);
  return `${formatWholeUsd(amountUsd)} takes it to ${after} of ${goalText}.`;
}

/**
 * The amount in the fund panel: one large number to type into, a few amounts to tap, and what the
 * amount does for the goal right under it.
 */
export function PanelAmountPicker({
  value,
  amountUsd,
  onChange,
  selectedPreset,
  onPresetSelect,
  error,
  disabled = false,
  maxAmountUsd,
  fullAmountUsd,
  goal,
  isAward = false,
}: Readonly<PanelAmountPickerProps>) {
  const inputId = useId();
  const errorId = useId();
  const reduceMotion = useReducedMotion();
  const hasFullAmount = fullAmountUsd != null && fullAmountUsd > 0;
  // With "Full amount" offered, three amounts leave it room on the same row.
  const presets = PANEL_PRESET_AMOUNTS_USD.filter(
    (usd) =>
      (maxAmountUsd == null || usd <= maxAmountUsd) && (!hasFullAmount || usd < fullAmountUsd)
  ).slice(0, hasFullAmount ? 3 : undefined);
  const isFullAmount = hasFullAmount && selectedPreset === fullAmountUsd;
  const hasGoal = !!goal && goal.goalUsd > 0;
  const currentShare = hasGoal ? Math.min(1, goal.currentUsd / goal.goalUsd) : 0;
  const previewShare = hasGoal
    ? Math.min(1 - currentShare, Math.max(0, amountUsd) / goal.goalUsd)
    : 0;
  // The amount that tips the fundraise over its goal pops once, and the bar shimmers.
  const remainingUsd = hasGoal ? Math.max(0, goal.goalUsd - goal.currentUsd) : 0;
  const completesGoal = hasGoal && remainingUsd > 0 && amountUsd >= remainingUsd;
  const [popCount, setPopCount] = useState(0);
  const wasCompleting = useRef(completesGoal);
  useEffect(() => {
    if (completesGoal && !wasCompleting.current) setPopCount((n) => n + 1);
    wasCompleting.current = completesGoal;
  }, [completesGoal]);

  return (
    <fieldset disabled={disabled} className="min-w-0">
      <label htmlFor={inputId} className="text-sm font-medium text-gray-600">
        {isAward ? 'Prize amount' : 'Amount'}
      </label>
      <motion.div
        key={popCount}
        animate={popCount > 0 && !reduceMotion ? { scale: [1, 1.04, 1] } : undefined}
        transition={{ duration: 0.4 }}
        className={cn(
          'mt-1 flex origin-left items-baseline border-b-2 pb-1 text-gray-900 transition-colors',
          error ? 'border-red-400' : 'border-gray-200 focus-within:border-primary-500'
        )}
      >
        <span
          aria-hidden="true"
          className="text-[52px] font-extrabold leading-none tracking-tight sm:text-[44px]"
        >
          $
        </span>
        <input
          id={inputId}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          placeholder="0"
          value={value}
          onChange={onChange}
          aria-invalid={!!error || undefined}
          aria-describedby={error ? errorId : undefined}
          className="w-full min-w-0 bg-transparent text-[52px] font-extrabold leading-none tracking-tight text-inherit placeholder:text-gray-300 focus:outline-none sm:text-[44px]"
        />
      </motion.div>
      {error && (
        <p id={errorId} className="mt-1.5 text-sm text-red-600">
          {error}
        </p>
      )}

      <div className="mt-3 flex flex-wrap gap-2">
        {presets.map((usd) => (
          <button
            key={usd}
            type="button"
            aria-pressed={selectedPreset === usd}
            onClick={() => onPresetSelect(usd)}
            className={cn(
              'h-9 flex-1 rounded-full border text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 sm:flex-none sm:px-3.5',
              selectedPreset === usd
                ? 'border-gray-900 bg-gray-900 text-white'
                : 'border-gray-200 bg-white text-gray-900 hover:border-gray-300 hover:bg-gray-50'
            )}
          >
            {formatWholeUsd(usd)}
          </button>
        ))}
        {hasFullAmount && (
          <button
            type="button"
            aria-pressed={isFullAmount}
            aria-label={`Full amount, ${formatWholeUsd(fullAmountUsd)}`}
            onClick={() => onPresetSelect(fullAmountUsd)}
            className={cn(
              'h-9 shrink-0 whitespace-nowrap rounded-full border px-3 text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 sm:px-3.5',
              isFullAmount
                ? 'border-gray-900 bg-gray-900 text-white'
                : 'border-gray-200 bg-white text-gray-900 hover:border-gray-300 hover:bg-gray-50'
            )}
          >
            Full amount
          </button>
        )}
      </div>

      {hasGoal && (
        <div className="relative mt-4">
          <div
            className="relative flex h-2 overflow-hidden rounded-full bg-gray-100"
            role="img"
            aria-label={`${formatWholeUsd(goal.currentUsd)} of ${formatWholeUsd(goal.goalUsd)} raised`}
          >
            <div className="h-full bg-green-600" style={{ width: `${currentShare * 100}%` }} />
            <div
              className="h-full bg-green-300 transition-[width] duration-300"
              style={{
                width: `${previewShare * 100}%`,
                // A sliver still shows, so a small gift visibly moves the bar.
                minWidth: previewShare > 0 ? 6 : 0,
              }}
            />
            {/* A full bar shimmers from green to gold while the amount completes the goal. */}
            <AnimatePresence>
              {completesGoal && (
                <motion.div
                  className="absolute inset-0"
                  style={{
                    backgroundImage:
                      'linear-gradient(90deg, #16a34a, #22c55e, #facc15, #22c55e, #16a34a)',
                    backgroundSize: '200% 100%',
                  }}
                  initial={{ opacity: 0 }}
                  animate={
                    reduceMotion
                      ? { opacity: 1 }
                      : { opacity: 1, backgroundPosition: ['0% 0%', '200% 0%'] }
                  }
                  exit={{ opacity: 0 }}
                  transition={{
                    opacity: { duration: 0.3 },
                    backgroundPosition: { duration: 2.4, ease: 'linear', repeat: Infinity },
                  }}
                />
              )}
            </AnimatePresence>
          </div>
          <p
            aria-live="polite"
            className={cn(
              'mt-2 text-sm leading-5',
              completesGoal ? 'font-semibold text-gray-900' : 'text-gray-600'
            )}
          >
            {impactLine(amountUsd, goal)}
          </p>
        </div>
      )}
    </fieldset>
  );
}
