/** Whole dollars, with room for any amount a fund would name. */
const MAX_DIGITS = 12;

/** A last "." or "," with at most two digits after it: cents, not thousands. */
const CENTS = /[.,](\d{0,2})$/;

/**
 * What a dollar field holds after an edit: its digits, then "." and the cents
 * if any were typed, so that "10,000.00" is not read as a million. Reads
 * "500.000" and "10.000,00" as they are meant too.
 *
 * `shown` is the field's text before the edit. Deleting from "1,000" leaves
 * "1,00", where the comma is the field's own separator and not a decimal one.
 */
export function readAmount(text: string, shown: string): string {
  const kept = text.replaceAll(/[^\d.,]/g, '');
  const match = CENTS.exec(kept);
  const isOwnComma = match?.[0].startsWith(',') && text.length < shown.length;
  const cents = isOwnComma ? null : match;
  const dollars = (cents ? kept.slice(0, cents.index) : kept)
    .replaceAll(/\D/g, '')
    .replace(/^0+/, '')
    .slice(0, MAX_DIGITS);
  return cents ? `${dollars}.${cents[1]}` : dollars;
}

/** What `readAmount` returned, as the field shows it: with thousands separators. */
export function showAmount(amount: string): string {
  const [dollars, cents] = amount.split('.');
  const separated = dollars && Number(dollars).toLocaleString('en-US');
  return cents === undefined ? separated : `${separated}.${cents}`;
}

/** The amount to keep: goals and RFP amounts are whole dollars, so without its cents. */
export const wholeDollars = (amount: string): string => amount.split('.')[0];
