import type { ComponentType } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { Landmark, Sprout, type LucideIcon } from 'lucide-react';
import { FUNDING_KIND_ICON } from '@/components/Funding/fundingKind';
import { cn } from '@/utils/styles';

/** An icon for a use, a step or a section: sized and coloured by its class names. */
export type MarkIcon = ComponentType<{ readonly className?: string }>;

/** A Lucide icon at the page's stroke weight. */
function lucide(Glyph: LucideIcon, name: string): MarkIcon {
  function Mark({ className }: { readonly className?: string }) {
    return <Glyph className={className} strokeWidth={1.75} aria-hidden />;
  }
  Mark.displayName = name;
  return Mark;
}

export const EarnIcon = lucide(Sprout, 'EarnIcon');
export const GovernIcon = lucide(Landmark, 'GovernIcon');

/** One of the site's own icons in `public/icons`, drawn in the text colour. */
function siteIcon(file: string, name: string): MarkIcon {
  const mask = `url(/icons/${file}.svg) center / contain no-repeat`;
  function Mark({ className }: { readonly className?: string }) {
    return (
      <span
        aria-hidden
        className={cn('inline-block bg-current', className)}
        style={{ mask, WebkitMask: mask }}
      />
    );
  }
  Mark.displayName = name;
  return Mark;
}

/** The site's hand holding a ResearchCoin. */
export const FundIcon = siteIcon('fund', 'FundIcon');

/** The bullhorn the top bar's + menu uses for a Request for Proposal. */
export function RfpIcon({ className }: { readonly className?: string }) {
  return <FontAwesomeIcon icon={FUNDING_KIND_ICON.rfp} className={className} aria-hidden />;
}
