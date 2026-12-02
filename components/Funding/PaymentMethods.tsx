'use client';

import { CreditCard, HandHeart, Landmark } from 'lucide-react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faApplePay, faGooglePay, faPaypal } from '@fortawesome/free-brands-svg-icons';
import { ResearchCoinIcon } from '@/components/ui/icons/ResearchCoinIcon';
import {
  AWARD_PAYMENT_METHODS,
  HIDDEN_PAYMENT_METHODS,
  type PaymentMethodType,
  type WalletAvailability,
} from './lib';
import { VISIBLE_DAF_PROVIDERS } from './DafProviderPicker';

/** The ways to pay that need no balance: their name and icon, at a given icon size. */
export const PAYMENT_METHOD_LOOKS = {
  credit_card: {
    title: 'Credit Card',
    icon: (size: number) => <CreditCard size={size} className="text-gray-600" />,
  },
  // The wallet marks are wide and short, so they're drawn a little larger to read at the same size.
  apple_pay: {
    title: 'Apple Pay',
    icon: (size: number) => (
      <FontAwesomeIcon
        icon={faApplePay}
        style={{ width: size + 2, height: size + 2 }}
        className="text-gray-800"
      />
    ),
  },
  google_pay: {
    title: 'Google Pay',
    icon: (size: number) => (
      <FontAwesomeIcon
        icon={faGooglePay}
        style={{ width: size + 2, height: size + 2 }}
        className="text-gray-600"
      />
    ),
  },
  paypal: {
    title: 'PayPal',
    icon: (size: number) => (
      <FontAwesomeIcon
        icon={faPaypal}
        style={{ width: size, height: size }}
        className="text-[#003087]"
      />
    ),
  },
  daf: {
    title: 'Donor-advised fund',
    icon: (size: number) => <HandHeart size={size} className="text-gray-600" />,
  },
  wire: {
    title: 'Wire transfer',
    icon: (size: number) => <Landmark size={size} className="text-gray-600" />,
  },
  rsc: {
    title: 'ResearchCoin',
    icon: (size: number) => <ResearchCoinIcon size={size} />,
  },
} satisfies Partial<
  Record<PaymentMethodType, { title: string; icon: (size: number) => React.ReactNode }>
>;

export interface PaymentMethodContext {
  isAward?: boolean;
  /** Whether a donor-advised fund or a wire can pay here: they go to the nonprofit's fund */
  offerDaf: boolean;
  walletAvailability: WalletAvailability;
}

/**
 * Whether a way to pay is offered here, before any balance is known. The payment list adds its
 * balance rules (funding pools, funding credits) on top.
 */
export function isPaymentMethodOffered(
  id: PaymentMethodType,
  { isAward = false, offerDaf, walletAvailability }: PaymentMethodContext
): boolean {
  if (HIDDEN_PAYMENT_METHODS.includes(id)) return false;
  if (isAward && !AWARD_PAYMENT_METHODS.includes(id)) return false;
  if (id === 'daf') return offerDaf && VISIBLE_DAF_PROVIDERS.length > 0;
  // A wire goes to the same fund as a DAF gift, so it's offered where they are.
  if (id === 'wire') return offerDaf;
  // Hidden while the wallet check runs, so a wallet this device lacks never shows. Stripe's
  // button shows Apple Pay first on Apple devices, so Google Pay would mislead there.
  if (id === 'apple_pay') return !walletAvailability.checking && walletAvailability.applePay;
  if (id === 'google_pay') {
    return (
      !walletAvailability.checking && walletAvailability.googlePay && !walletAvailability.applePay
    );
  }
  return true;
}

/** In the order a newcomer looks for them: the familiar ones first. */
const ACCEPTED_ORDER = [
  'credit_card',
  'apple_pay',
  'google_pay',
  'paypal',
  'daf',
  'wire',
  'rsc',
] as const satisfies readonly (keyof typeof PAYMENT_METHOD_LOOKS)[];

/**
 * The ways to pay, shown before the payment methods can be: to someone signed out, on the
 * amount screen. Not a picker; the methods are picked once signed in.
 */
export function AcceptedPaymentMethods(context: Readonly<PaymentMethodContext>) {
  const methods = ACCEPTED_ORDER.filter((id) => isPaymentMethodOffered(id, context));
  return (
    <div>
      <p className="text-sm font-medium text-gray-700">Ways to pay</p>
      <ul className="mt-2 flex flex-wrap gap-2">
        {methods.map((id) => (
          <li
            key={id}
            className="flex items-center gap-1.5 rounded-full border border-gray-200 px-2.5 py-1 text-xs text-gray-700"
          >
            <span className="flex shrink-0 items-center" aria-hidden="true">
              {PAYMENT_METHOD_LOOKS[id].icon(14)}
            </span>
            {PAYMENT_METHOD_LOOKS[id].title}
          </li>
        ))}
      </ul>
    </div>
  );
}
