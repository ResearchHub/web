import { formatRSC } from './number';
import type { Currency } from '@/types/root';

/**
 * Dollars short enough for a chip or a narrow cell: $850, $2.4K, $10.2K, $250K,
 * $1.2M. Each unit starts where rounding would carry into it, so $999,999 reads
 * $1M rather than $1000K. With `wholeThousands`, anything from $1,000 up to a
 * million rounds to the nearest thousand ($4,534 reads $5K, $150,421 reads
 * $150K), for a figure read at a glance.
 */
export function formatCompactAmount(
  usd: number,
  { wholeThousands = false }: { readonly wholeThousands?: boolean } = {}
): string {
  const oneDecimal = (n: number) => parseFloat(n.toFixed(1));
  if (usd >= 999_500) return `$${oneDecimal(usd / 1_000_000)}M`;
  if (usd >= (wholeThousands ? 1_000 : 99_500)) return `$${Math.round(usd / 1_000)}K`;
  if (usd >= 1_000) return `$${oneDecimal(usd / 1_000)}K`;
  return `$${Math.round(usd).toLocaleString()}`;
}

interface FormatCurrencyOptions {
  amount: number;
  showUSD: boolean;
  exchangeRate: number;
  shorten?: boolean;
  /**
   * If true, the amount is already in the target currency and should not be converted.
   * Useful when the caller has pre-calculated the amount (e.g., Foundation bounty flat fee).
   */
  skipConversion?: boolean;
}

export const formatCurrency = ({
  amount,
  showUSD,
  exchangeRate,
  shorten = false,
  skipConversion = false,
}: FormatCurrencyOptions): string => {
  if (showUSD) {
    // Use the amount as-is if skipConversion is true, otherwise convert from RSC to USD
    const usdAmount = skipConversion ? amount : exchangeRate > 0 ? amount * exchangeRate : amount;
    if (shorten && usdAmount >= 1000) {
      const rounded = Math.round(usdAmount / 1000);
      if (rounded >= 1000) {
        const millions = usdAmount / 1000000;
        const formatted =
          millions >= 10 ? `${Math.round(millions)}` : `${parseFloat(millions.toFixed(1))}`;
        return `$${formatted}M`;
      }
      return `$${rounded}K`;
    }
    // Whole dollars would round a sub-dollar amount to a misleading $0.
    if (usdAmount > 0 && usdAmount < 1) return `$${usdAmount.toFixed(2)}`;
    return `$${Math.round(usdAmount).toLocaleString()}`;
  }

  return formatRSC({ amount, shorten });
};

export interface CurrencyAmount {
  amount: number;
  currency: Currency;
}

interface FormatCurrencyAmountOptions extends CurrencyAmount {
  showUSD: boolean;
  exchangeRate: number;
  shorten?: boolean;
}

function toDisplayPrecision(amount: number): number {
  return Math.round(amount * 100) / 100;
}

/**
 * Formats an amount whose source currency is known, converting only when the
 * preferred display currency differs. Without an exchange rate the amount stays
 * in its source currency instead of being mislabeled.
 */
export const formatCurrencyAmount = ({
  amount,
  currency,
  showUSD,
  exchangeRate,
  shorten = false,
}: FormatCurrencyAmountOptions): string => {
  const sourceIsUSD = currency === 'USD';
  const inUSD = exchangeRate > 0 ? showUSD : sourceIsUSD;

  let displayed = amount;
  if (sourceIsUSD !== inUSD) {
    displayed = sourceIsUSD ? amount / exchangeRate : amount * exchangeRate;
  }

  return formatCurrency({
    amount: toDisplayPrecision(displayed),
    showUSD: inUSD,
    exchangeRate: 1,
    skipConversion: true,
    shorten,
  });
};
