import type { DafSponsor } from '@/types/dafGrant';
import type { PaymentIntentTarget } from '@/services/payment.service';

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
  daf: PLATFORM_FEE_PERCENTAGE_CARD,
  endaoment: PLATFORM_FEE_PERCENTAGE_CARD,
  daf_grant: PLATFORM_FEE_PERCENTAGE_CARD,
  wire: PLATFORM_FEE_PERCENTAGE_CARD,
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
  | 'daf'
  | 'endaoment'
  | 'daf_grant'
  | 'wire'
  | 'apple_pay'
  | 'google_pay'
  | 'paypal';

/**
 * Payment methods that are temporarily hidden from the UI.
 * These can be re-enabled when the integration is complete.
 */
export const HIDDEN_PAYMENT_METHODS: PaymentMethodType[] = ['paypal'];

/**
 * Every donor-advised fund is one payment option. `daf` is that option before
 * the donor picks their DAF; Endaoment turns it into `endaoment` (paid now
 * from the connected fund), any other DAF into `daf_grant` (a grant they
 * recommend at their sponsor).
 */
export const DAF_PAYMENT_METHODS = ['daf', 'endaoment', 'daf_grant'] as const;
export type DafPaymentMethod = (typeof DAF_PAYMENT_METHODS)[number];

export const isDafPaymentMethod = (
  method: PaymentMethodType | null | undefined
): method is DafPaymentMethod =>
  !!method && (DAF_PAYMENT_METHODS as readonly PaymentMethodType[]).includes(method);

/**
 * The methods paid on the spot. The DAF methods and a wire have screens of their own instead:
 * the donor sends the money from elsewhere.
 */
export type PayNowMethod = Exclude<PaymentMethodType, DafPaymentMethod | 'wire'>;

/** A DAF the donor can pick under the donor-advised fund option. */
export type DafProvider = 'ENDAOMENT' | DafSponsor;

export const dafProviderPaymentMethod = (provider: DafProvider): DafPaymentMethod =>
  provider === 'ENDAOMENT' ? 'endaoment' : 'daf_grant';

/**
 * The ResearchHub Charitable Fund's public page at Endaoment. ResearchHub is a company; Endaoment,
 * a 501(c)(3), holds the fund that DAF gifts and wires go to.
 */
export const RESEARCHHUB_FUND_URL = 'https://app.endaoment.org/researchhub';

/** The 501(c)(3) a donor's DAF sponsor pays; it holds the ResearchHub Charitable Fund. */
export const DAF_GRANT_PAYEE = { name: 'Endaoment', ein: '84-4661797' } as const;

/**
 * Where a donor wires a gift: Endaoment's domestic account, which credits our fund when the
 * memo names it. As Endaoment's public API serves them, at
 * https://api.endaoment.org/v1/donation-pledges/wire/details/domestic.
 */
export const WIRE_TRANSFER = {
  beneficiary: {
    name: 'Endaoment',
    accountNumber: '202384704442',
    typeOfAccount: 'Checking',
    address: '40 Bernal Heights Boulevard, San Francisco, CA 94110, USA',
  },
  receivingBank: {
    abaRoutingNumber: '091311229',
    name: 'Choice Financial Group',
    address: '4501 23rd Avenue S Fargo, ND 58104, USA',
  },
} as const;

/** The wire's memo: it routes the money to our fund, and tells staff what it funds. */
export const wireMemo = (target: PaymentIntentTarget): string =>
  `For further credit to ResearchHub Charitable Fund, ${
    target.fundingPoolId == null
      ? `fundraise ${target.fundraiseId}`
      : `funding pool ${target.fundingPoolId}`
  }`;

/**
 * DAF sponsors a donor can recommend a grant from, largest first: the square
 * logo beside each sponsor's name, where to sign in, and its smallest grant in
 * USD where it has one.
 */
export const DAF_SPONSORS: Record<
  DafSponsor,
  {
    name: string;
    logo: string | null;
    url: string | null;
    minimumGrantUsd?: number;
  }
> = {
  FIDELITY_CHARITABLE: {
    name: 'Fidelity Charitable',
    logo: '/logos/daf/fidelity-charitable.jpg',
    url: 'https://www.fidelitycharitable.org',
    minimumGrantUsd: 50,
  },
  NATIONAL_PHILANTHROPIC_TRUST: {
    name: 'National Philanthropic Trust',
    logo: '/logos/daf/national-philanthropic-trust.svg',
    url: 'https://www.nptrust.org',
    minimumGrantUsd: 250,
  },
  SCHWAB_DAFGIVING360: {
    name: 'Schwab DAFgiving360',
    logo: '/logos/daf/dafgiving360.png',
    url: 'https://www.dafgiving360.org',
    minimumGrantUsd: 50,
  },
  VANGUARD_CHARITABLE: {
    name: 'Vanguard Charitable',
    logo: '/logos/daf/vanguard-charitable.svg',
    url: 'https://www.vanguardcharitable.org',
    minimumGrantUsd: 500,
  },
  GOLDMAN_SACHS: {
    name: 'Goldman Sachs Philanthropy Fund',
    logo: '/logos/daf/goldman-sachs.svg',
    url: 'https://pwm.gs.com/nam/en-us/what-we-do/philanthropic-strategy',
  },
  SILICON_VALLEY_CF: {
    name: 'Silicon Valley Community Foundation',
    logo: '/logos/daf/silicon-valley-community-foundation.png',
    url: 'https://www.svcf.org',
  },
  MORGAN_STANLEY_GIFT: {
    name: 'Morgan Stanley GIFT',
    logo: '/logos/daf/morgan-stanley.png',
    url: 'https://www.morganstanley.com/what-we-do/wealth-management/gift',
    minimumGrantUsd: 250,
  },
  AMERICAN_ENDOWMENT_FOUNDATION: {
    name: 'American Endowment Foundation',
    logo: '/logos/daf/american-endowment-foundation.png',
    url: 'https://www.aefonline.org',
    minimumGrantUsd: 250,
  },
  REN: {
    name: 'Ren',
    logo: '/logos/daf/ren.webp',
    url: 'https://www.reninc.com',
    minimumGrantUsd: 250,
  },
  NATIONAL_CHRISTIAN_FOUNDATION: {
    name: 'National Christian Foundation',
    logo: '/logos/daf/national-christian-foundation.webp',
    url: 'https://www.ncfgiving.com',
    minimumGrantUsd: 100,
  },
  BANK_OF_AMERICA: {
    name: 'Bank of America Charitable Gift Fund',
    logo: '/logos/daf/bank-of-america.png',
    url: 'https://www.bankofamerica.com/philanthropic/',
    minimumGrantUsd: 250,
  },
  JEWISH_COMMUNAL_FUND: {
    name: 'Jewish Communal Fund',
    logo: '/logos/daf/jewish-communal-fund.png',
    url: 'https://jcfny.org',
  },
  RAYMOND_JAMES_CHARITABLE: {
    name: 'Raymond James Charitable',
    logo: '/logos/daf/raymond-james-charitable.png',
    url: 'https://www.raymondjamescharitable.org',
    minimumGrantUsd: 100,
  },
  US_CHARITABLE_GIFT_TRUST: {
    name: 'U.S. Charitable Gift Trust',
    logo: null,
    url: 'https://www.uscharitablegifttrust.org',
  },
  DAFFY: {
    name: 'Daffy',
    logo: '/logos/daf/daffy.svg',
    url: 'https://www.daffy.org',
    minimumGrantUsd: 18,
  },
  OTHER: {
    name: 'Another provider',
    logo: null,
    url: null,
  },
};

/**
 * The DAFs in the order the picker lists them: Endaoment first, since it pays
 * now, then the other sponsors largest first, then "Another provider".
 */
export const DAF_PROVIDERS: DafProvider[] = [
  'ENDAOMENT',
  ...(Object.keys(DAF_SPONSORS) as DafSponsor[]),
];

export const AWARD_PAYMENT_METHODS: readonly PaymentMethodType[] = [
  'rsc',
  'funding_pool',
  'credit_card',
  'apple_pay',
  'google_pay',
];
