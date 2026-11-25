import { useFormContext } from 'react-hook-form';
import { isAwardMechanism } from '@/components/Funding/lib/fundingMechanism';
import { Switch } from '@/components/ui/Switch';
import { cn } from '@/utils/styles';
import type { SectionProps } from './SectionProps';
import type { PublishingFormData } from '../schema';

/**
 * Lets the RFP's funding pool take gifts from donor-advised funds (Endaoment).
 * Prize RFPs pay for results, so they don't offer it.
 */
export function GrantAcceptsDafSection({ className }: SectionProps) {
  const { watch, setValue } = useFormContext<PublishingFormData>();
  const checked = Boolean(watch('acceptsDaf'));

  if (isAwardMechanism(watch('fundingMechanism'))) return null;

  return (
    <div className={cn('flex items-start justify-between gap-4 px-6 py-3', className)}>
      <div>
        <h3
          id="grant-accepts-daf-label"
          className="text-[15px] font-semibold tracking-tight text-gray-900"
        >
          Accept donor-advised fund gifts
        </h3>
        <p className="text-sm text-gray-500">Goes only to proposals at nonprofits</p>
      </div>
      <Switch
        checked={checked}
        aria-labelledby="grant-accepts-daf-label"
        onCheckedChange={(next) =>
          setValue('acceptsDaf', next, { shouldDirty: true, shouldValidate: true })
        }
        className="mt-0.5 shrink-0"
      />
    </div>
  );
}
