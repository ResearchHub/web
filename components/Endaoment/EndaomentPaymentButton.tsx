'use client';

import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useEndaoment } from '@/contexts/EndaomentContext';
import { EndaomentConnectButton } from './EndaomentConnectButton';
import type { EndaomentFund } from '@/services/endaoment.service';

interface EndaomentPaymentButtonProps {
  /** Whether a payment is currently being processed */
  readonly isProcessing?: boolean;
  /** The selected Endaoment fund to pay from */
  readonly selectedFund: EndaomentFund | null;
  /** Whether the selected fund has sufficient balance for the payment */
  readonly hasSufficientFunds?: boolean;
  /** Callback when user confirms payment */
  readonly onConfirm: () => void;
  /** Replaces "Connect Endaoment" while not connected. */
  readonly connectLabel?: string;
  /** Replaces "Confirm & Pay" once connected. */
  readonly confirmLabel?: string;
  /** The address Endaoment returns to after connecting; this page when left out. */
  readonly getReturnUrl?: () => string;
}

/**
 * Smart Endaoment payment button that adapts to the user's connection state:
 * - Not connected: shows the EndaomentConnectButton (OAuth flow)
 * - Loading: shows a disabled button with spinner
 * - Connected without fund selected: shows disabled "Confirm & Pay" button
 * - Connected with fund selected: shows enabled "Confirm & Pay" button
 */
export function EndaomentPaymentButton({
  isProcessing = false,
  selectedFund,
  hasSufficientFunds = true,
  onConfirm,
  connectLabel,
  confirmLabel = 'Confirm & Pay',
  getReturnUrl,
}: EndaomentPaymentButtonProps) {
  const { connected, isLoading } = useEndaoment();

  // While checking connection status, show a loading state
  if (isLoading) {
    return (
      <Button type="button" variant="default" disabled className="w-full h-12 text-base">
        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
        Checking Endaoment...
      </Button>
    );
  }

  // Not connected: show the connect button to initiate OAuth
  if (!connected) {
    return (
      <EndaomentConnectButton
        variant="default"
        className="w-full h-12 text-base"
        label={connectLabel}
        getReturnUrl={getReturnUrl}
      />
    );
  }

  // Connected: enable button only when a fund is selected and has sufficient balance
  const isDisabled = isProcessing || !selectedFund || !hasSufficientFunds;

  return (
    <Button
      type="button"
      variant="default"
      disabled={isDisabled}
      className="w-full h-12 text-base"
      onClick={onConfirm}
    >
      {isProcessing ? 'Processing...' : confirmLabel}
    </Button>
  );
}
