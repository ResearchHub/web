'use client';

import { Button } from '@/components/ui/Button';
import { StickyActionBar } from '@/components/ui/StickyActionBar';
import { FundButton } from '@/components/Funding/FundButton';
import { useGrantPage } from '@/components/Funding/GrantPageContext';
import { isAwardMechanism } from '@/components/Funding/lib/fundingMechanism';

/** Apply and Fund, for the RFP page wherever its pool card is hidden. */
export function GrantActionBar() {
  const { canApply, isPoolOpen, applyToRfp, fundingMechanism } = useGrantPage();

  // Contributions need the RFP open too, so with nothing to apply to there is nothing to fund.
  if (!canApply) return null;

  return (
    <StickyActionBar besideSidebar>
      <Button variant="outlined" size="lg" onClick={applyToRfp} className="flex-1">
        Apply
      </Button>
      {isPoolOpen && (
        <FundButton size="lg" className="flex-1">
          {isAwardMechanism(fundingMechanism) ? 'Add to prize' : 'Fund'}
        </FundButton>
      )}
    </StickyActionBar>
  );
}
