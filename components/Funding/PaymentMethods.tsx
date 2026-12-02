'use client';

import { useId, useState } from 'react';
import { Check, CreditCard, HandHeart, Landmark } from 'lucide-react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faApplePay, faGooglePay, faPaypal } from '@fortawesome/free-brands-svg-icons';
import { ResearchCoinIcon } from '@/components/ui/icons/ResearchCoinIcon';
import {
  AWARD_PAYMENT_METHODS,
  HIDDEN_PAYMENT_METHODS,
  type PaymentMethodType,
  type WalletAvailability,
} from './lib';
import { cn } from '@/utils/styles';
import { DafProviderLogo, VISIBLE_DAF_PROVIDERS } from './DafProviderPicker';

/** The ways to pay that need no balance: their name, what they are, and icon at a given size. */
export const PAYMENT_METHOD_LOOKS = {
  credit_card: {
    title: 'Credit Card',
    description: 'Debit or credit',
    icon: (size: number) => <CreditCard size={size} className="text-gray-600" />,
  },
  // The wallet marks are wide and short, so they're drawn a little larger to read at the same size.
  apple_pay: {
    title: 'Apple Pay',
    description: 'On this device',
    icon: (size: number) => (
      <FontAwesomeIcon
        icon={faApplePay}
        // Scaled rather than sized up, so the name beside it stays where it is.
        style={{ width: size + 2, height: size + 2, transform: 'scale(1.1)' }}
        className="text-gray-800"
      />
    ),
  },
  google_pay: {
    title: 'Google Pay',
    description: 'On this device',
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
    description: 'Your PayPal account',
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
    description: 'Endaoment, Fidelity, Schwab and more',
    icon: (size: number) => <HandHeart size={size} className="text-gray-600" />,
  },
  wire: {
    title: 'Wire transfer',
    description: 'From your bank account',
    icon: (size: number) => <Landmark size={size} className="text-gray-600" />,
  },
  rsc: {
    title: 'ResearchCoin',
    description: 'From your RSC balance',
    icon: (size: number) => <ResearchCoinIcon size={size} />,
  },
} satisfies Partial<
  Record<
    PaymentMethodType,
    { title: string; description: string; icon: (size: number) => React.ReactNode }
  >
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

/** Sponsors whose logos stand for the donor-advised funds: a few, large enough to know. */
const DAF_LOGOS = VISIBLE_DAF_PROVIDERS.slice(0, 3);

type AcceptedMethod = (typeof ACCEPTED_ORDER)[number];

/**
 * The ways to pay, shown to someone signed out on the amount screen, where the payment methods
 * can't show yet. Picking one only marks it: the way on is signing in.
 */
export function AcceptedPaymentMethods(context: Readonly<PaymentMethodContext>) {
  const labelId = useId();
  const methods = ACCEPTED_ORDER.filter((id) => isPaymentMethodOffered(id, context));
  // The first shown until one is picked, so the wallet appearing later doesn't move the pick.
  const [picked, setPicked] = useState<AcceptedMethod | null>(null);
  const selected = picked && methods.includes(picked) ? picked : methods[0];
  return (
    <div>
      <p id={labelId} className="text-sm font-medium text-gray-700">
        Ways to pay
      </p>
      <div role="radiogroup" aria-labelledby={labelId} className="mt-2 grid grid-cols-2 gap-2">
        {methods.map((id, index) => {
          const isSelected = id === selected;
          return (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => setPicked(id)}
              className={cn(
                'relative rounded-xl border p-3 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500',
                isSelected
                  ? 'border-primary-500 bg-primary-50/50 ring-1 ring-primary-500'
                  : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50',
                // An odd last card spans the row rather than leaving a hole beside it.
                index === methods.length - 1 && methods.length % 2 === 1 && 'col-span-2'
              )}
            >
              {isSelected && (
                <span className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-primary-600 text-white">
                  <Check className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
                </span>
              )}
              <span className="flex h-6 items-center justify-between" aria-hidden="true">
                {PAYMENT_METHOD_LOOKS[id].icon(20)}
                {id === 'daf' && (
                  <span className="flex">
                    {DAF_LOGOS.map((provider, i) => (
                      <DafProviderLogo
                        key={provider}
                        provider={provider}
                        className={cn(
                          'h-6 w-6 border border-gray-100 bg-white ring-2 ring-white',
                          i > 0 && '-ml-1'
                        )}
                      />
                    ))}
                  </span>
                )}
              </span>
              <span className="mt-2 block text-sm font-medium text-gray-900">
                {PAYMENT_METHOD_LOOKS[id].title}
              </span>
              <span className="block text-xs text-gray-500">
                {PAYMENT_METHOD_LOOKS[id].description}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
