'use client';

import { Loader2 } from 'lucide-react';
import { Button, ButtonProps } from '@/components/ui/Button';
import { useConnectEndaoment } from '@/components/Endaoment/lib/hooks/useConnectEndaoment';

interface EndaomentConnectButtonProps {
  readonly variant?: ButtonProps['variant'];
  readonly size?: ButtonProps['size'];
  readonly className?: string;
  /** Replaces "Connect Endaoment". */
  readonly label?: string;
  /** The address Endaoment returns to; this page when left out. */
  readonly getReturnUrl?: () => string;
}

export function EndaomentConnectButton({
  variant = 'outlined',
  size = 'default',
  className,
  label = 'Connect Endaoment',
  getReturnUrl,
}: EndaomentConnectButtonProps) {
  const { connect, isConnecting } = useConnectEndaoment(getReturnUrl);

  return (
    <Button
      onClick={connect}
      disabled={isConnecting}
      variant={variant}
      size={size}
      className={className}
    >
      {isConnecting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
      {isConnecting ? 'Connecting...' : label}
    </Button>
  );
}
