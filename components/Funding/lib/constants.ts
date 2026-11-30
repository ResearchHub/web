import type { DafSponsor } from '@/types/dafGrant';
import { isProduction } from '@/utils/featureFlags';

/**
 * Platform fee percentage for RSC payments.
 * Credit card methods (credit_card, apple_pay, google_pay, paypal) use a higher rate.
 * @see PAYMENT_FEES for per-method fee percentages.
 */
export const PLATFORM_FEE_PERCENTAGE_RSC = 7;

/**
 * Platform fee percentage for credit card / wallet payment methods.
 */
export const PLATFORM_FEE_PERCENTAGE_CARD = 9;

/**
 * Payment processing fee for non-RSC payment methods.
 * This covers credit card processing costs.
 */
export const PAYMENT_PROCESSING_FEE = {
  percentage: 2.9,
  fixedCents: 30, // $0.30
} as const;

/**
 * Payment methods that incur payment processing fees.
 * RSC payments do not have processing fees.
 */
export const METHODS_WITH_PROCESSING_FEE: PaymentMethodType[] = [
  'credit_card',
  'apple_pay',
  'google_pay',
  'paypal',
];

/**
 * Per-method platform fee percentages.
 * RSC payments have a lower fee; credit card / wallet methods have a higher fee.
 * Allocating from an RFP funding pool (RSC or donor-advised fund dollars) has no platform fee.
 */
export const PAYMENT_FEES = {
  rsc: PLATFORM_FEE_PERCENTAGE_RSC,
  funding_credits: PLATFORM_FEE_PERCENTAGE_RSC,
  funding_pool: 0,
  funding_pool_daf: 0,
  credit_card: PLATFORM_FEE_PERCENTAGE_CARD,
  apple_pay: PLATFORM_FEE_PERCENTAGE_CARD,
  google_pay: PLATFORM_FEE_PERCENTAGE_CARD,
  paypal: PLATFORM_FEE_PERCENTAGE_CARD,
  endaoment: PLATFORM_FEE_PERCENTAGE_CARD,
  daf_grant: PLATFORM_FEE_PERCENTAGE_CARD,
} as const;

/**
 * Payment method types supported by the funding system.
 */
export type PaymentMethodType =
  | 'rsc'
  | 'funding_credits'
  | 'funding_pool'
  | 'funding_pool_daf'
  | 'credit_card'
  | 'endaoment'
  | 'daf_grant'
  | 'apple_pay'
  | 'google_pay'
  | 'paypal';

/**
 * Payment methods that are temporarily hidden from the UI.
 * These can be re-enabled when the integration is complete.
 * Grants from other DAFs stay off production until Endaoment confirms it accepts them.
 */
export const HIDDEN_PAYMENT_METHODS: PaymentMethodType[] = isProduction()
  ? ['paypal', 'daf_grant']
  : ['paypal'];

/** The 501(c)(3) a donor's DAF sponsor pays; it holds the ResearchHub Charitable Fund. */
export const DAF_GRANT_PAYEE = { name: 'Endaoment', ein: '84-4661797' } as const;

/**
 * DAF sponsors a donor can recommend a grant from: the badge and hint on each
 * sponsor's card, where to sign in, and its smallest grant in USD where it has one.
 */
export const DAF_SPONSORS: Record<
  DafSponsor,
  {
    name: string;
    initials: string;
    badgeClassName: string;
    hint: string;
    url: string | null;
    minimumGrantUsd?: number;
  }
> = {
  FIDELITY_CHARITABLE: {
    name: 'Fidelity Charitable',
    initials: 'FC',
    badgeClassName: 'bg-green-700',
    hint: 'Paste 4 fields',
    url: 'https://www.fidelitycharitable.org',
    minimumGrantUsd: 50,
  },
  SCHWAB_DAFGIVING360: {
    name: 'Schwab DAFgiving360',
    initials: 'S',
    badgeClassName: 'bg-sky-600',
    hint: 'Paste 4 fields',
    url: 'https://www.dafgiving360.org',
    minimumGrantUsd: 50,
  },
  VANGUARD_CHARITABLE: {
    name: 'Vanguard Charitable',
    initials: 'V',
    badgeClassName: 'bg-red-800',
    hint: '$500 minimum',
    url: 'https://www.vanguardcharitable.org',
    minimumGrantUsd: 500,
  },
  NATIONAL_PHILANTHROPIC_TRUST: {
    name: 'National Philanthropic Trust',
    initials: 'NPT',
    badgeClassName: 'bg-violet-700',
    hint: 'Paste 4 fields',
    url: 'https://www.nptrust.org',
  },
  OTHER: {
    name: 'Another provider',
    initials: '+',
    badgeClassName: 'bg-gray-500',
    hint: 'Community foundation, bank…',
    url: null,
  },
};

export const AWARD_PAYMENT_METHODS: readonly PaymentMethodType[] = [
  'rsc',
  'funding_pool',
  'credit_card',
  'apple_pay',
  'google_pay',
];
