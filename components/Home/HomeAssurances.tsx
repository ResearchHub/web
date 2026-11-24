'use client';

import { useRef, type ReactNode } from 'react';
import { Check } from 'lucide-react';
import { Tooltip } from '@/components/ui/Tooltip';
import { cn } from '@/utils/styles';
import { type HomeAssurance, useHomeAnalytics } from './homeAnalytics';
import {
  HOME_DAF_ASSURANCE,
  HOME_DAF_FOOTNOTE,
  HOME_DAF_PROVIDERS,
  HOME_TAX_ASSURANCE,
  HOME_TAX_FOOTNOTE,
} from './homeCopy';

function GreenCheck({ className }: { readonly className?: string }) {
  return <Check className={cn('shrink-0', className)} strokeWidth={2.5} aria-hidden />;
}

function TaxTip() {
  return (
    <div className="space-y-1">
      <p className="font-semibold">{HOME_TAX_ASSURANCE}</p>
      <p className="text-[13px] leading-snug text-gray-300">{HOME_TAX_FOOTNOTE}</p>
    </div>
  );
}

function DafTip() {
  return (
    <div className="space-y-2">
      <div className="space-y-1">
        <p className="font-semibold">{HOME_DAF_ASSURANCE}</p>
        <p className="text-[13px] leading-snug text-gray-300">{HOME_DAF_FOOTNOTE}</p>
      </div>
      <ul className="space-y-1 text-[13px]">
        {HOME_DAF_PROVIDERS.map((name) => (
          <li key={name} className="flex items-center gap-2">
            <GreenCheck className="h-3.5 w-3.5 text-emerald-400" />
            {name}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** One assurance: a green check and its label, with a dark tooltip that says what it covers. */
function Assurance({
  label,
  marker,
  tip,
  description,
  onView,
}: {
  readonly label: string;
  readonly marker?: string;
  readonly tip: ReactNode;
  readonly description: string;
  readonly onView: () => void;
}) {
  return (
    <li>
      <Tooltip content={tip} theme="dark" position="top" width="w-64">
        <span
          tabIndex={0}
          onMouseEnter={onView}
          onFocus={onView}
          className="flex cursor-help items-center gap-1 rounded outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
        >
          <GreenCheck className="h-4 w-4 text-emerald-500" />
          <span className="underline decoration-gray-300 decoration-dotted underline-offset-4">
            {label}
          </span>
          {marker && (
            <span aria-hidden className="text-gray-400">
              {marker}
            </span>
          )}
          <span className="sr-only">: {description}</span>
        </span>
      </Tooltip>
    </li>
  );
}

/** Tax-deductible and DAF eligible, beside Draft it. */
export function HomeAssurances({ className }: { readonly className?: string }) {
  const analytics = useHomeAnalytics();
  const viewed = useRef(new Set<HomeAssurance>());
  const viewOnce = (assurance: HomeAssurance) => () => {
    if (viewed.current.has(assurance)) return;
    viewed.current.add(assurance);
    analytics.assuranceViewed(assurance);
  };

  return (
    <ul
      className={cn(
        'flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[13px] font-medium text-gray-700 tablet:!text-[13.5px]',
        className
      )}
    >
      <Assurance
        label={HOME_TAX_ASSURANCE}
        marker="*"
        tip={<TaxTip />}
        description={HOME_TAX_FOOTNOTE}
        onView={viewOnce('tax_deductible')}
      />
      <Assurance
        label={HOME_DAF_ASSURANCE}
        tip={<DafTip />}
        description={`${HOME_DAF_FOOTNOTE} ${HOME_DAF_PROVIDERS.join(', ')}`}
        onView={viewOnce('daf_eligible')}
      />
    </ul>
  );
}
