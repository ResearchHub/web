'use client';

import { FileUp } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { StickyActionBar } from '@/components/ui/StickyActionBar';
import { FundButton } from '@/components/Funding/FundButton';
import { useGrantPage } from '@/components/Funding/GrantPageContext';
import { isAwardMechanism } from '@/components/Funding/lib/fundingMechanism';

/**
 * Apply and Fund, along the bottom of the RFP page: across a phone, sized to
 * their labels at the bar's right end from tablet up.
 */
export function GrantActionBar() {
  const { canApply, isPoolOpen, applyToRfp, fundingMechanism } = useGrantPage();

  // Contributions need the RFP open too, so with nothing to apply to there is nothing to fund.
  if (!canApply) return null;

  return (
    <StickyActionBar>
      <Button
        variant="outlined"
        size="lg"
        onClick={applyToRfp}
        className="flex-1 gap-2 tablet:!ml-auto tablet:!min-w-[160px] tablet:!flex-none"
      >
        <FileUp className="h-4 w-4" />
        Apply
      </Button>
      {isPoolOpen && (
        <FundButton size="lg" className="flex-1 tablet:!min-w-[160px] tablet:!flex-none">
          {isAwardMechanism(fundingMechanism) ? 'Add to prize' : 'Fund'}
        </FundButton>
      )}
    </StickyActionBar>
  );
}
