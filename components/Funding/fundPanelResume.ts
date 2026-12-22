import type { PaymentMethodType } from './lib/constants';

/**
 * Signing in with Google or X, opening an email sign-up's link and connecting Endaoment all
 * leave the page. The address they come back to carries what the funder was paying with and how
 * much, so the page reopens the fund panel where they left it. An amount alone works too:
 * `?fund_amount=250` on a proposal, an RFP or its landing page opens the panel at $250.
 */
const FUND_METHOD_PARAM = 'fund_with';
const FUND_AMOUNT_PARAM = 'fund_amount';
/** The API adds this to the address once Endaoment is connected. */
const ENDAOMENT_CONNECTED_PARAM = 'endaoment_connected';

/** What a funder can pick before signing in, and Endaoment, which they connect after. */
const RESUMABLE_METHODS = [
  'credit_card',
  'apple_pay',
  'google_pay',
  'rsc',
  'daf',
  'wire',
  'endaoment',
] as const satisfies readonly PaymentMethodType[];

/** Where the fund panel picks up after a round trip away. */
export interface FundPanelResume {
  /** What the funder was paying with; null opens on the usual method. */
  method: (typeof RESUMABLE_METHODS)[number] | null;
  /** The amount they had entered; null opens on the usual amount. */
  amountUsd: number | null;
}

function readResume(params: URLSearchParams): FundPanelResume | null {
  const method =
    RESUMABLE_METHODS.find((m) => m === params.get(FUND_METHOD_PARAM)) ??
    (params.get(ENDAOMENT_CONNECTED_PARAM) === 'true' ? 'endaoment' : null);
  const amount = Number(params.get(FUND_AMOUNT_PARAM));
  const amountUsd = Number.isFinite(amount) && amount > 0 ? amount : null;
  return method || amountUsd ? { method, amountUsd } : null;
}

/** Whether an address on this site brings a funder back to a payment. */
export function isFundReturn(href: string): boolean {
  return readResume(new URL(href, globalThis.location.origin).searchParams) !== null;
}

/** What this page's address says to pick up, dropped from it so a reload doesn't do it again. */
export function takeFundPanelResume(): FundPanelResume | null {
  const url = new URL(globalThis.location.href);
  const resume = readResume(url.searchParams);
  if (!resume) return null;
  for (const param of [FUND_METHOD_PARAM, FUND_AMOUNT_PARAM, ENDAOMENT_CONNECTED_PARAM]) {
    url.searchParams.delete(param);
  }
  // Through Next's router, so a later `router.refresh()` doesn't bring them back.
  globalThis.history.replaceState(null, '', url.toString());
  return resume;
}

/**
 * The address that brings a funder back to the payment they are making: `path`, or the page they
 * are on. A panel opened from a list gives the path of the item's own page, which can reopen it.
 */
export function buildFundReturnUrl(
  { method, amountUsd }: { method: PaymentMethodType | null; amountUsd: number },
  path?: string
): string {
  const url = new URL(path ?? globalThis.location.href, globalThis.location.origin);
  if (method) url.searchParams.set(FUND_METHOD_PARAM, method);
  url.searchParams.set(FUND_AMOUNT_PARAM, String(amountUsd));
  return url.toString();
}
