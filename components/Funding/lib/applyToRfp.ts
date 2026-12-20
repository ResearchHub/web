import { handOffRfp } from '@/components/AIMode/rfpHandoff';
import { newDraftTarget, workspaceHref } from '@/components/AIMode/workspaceUrl';
import AnalyticsService, { LogEvent } from '@/services/analytics.service';
import type { SelectedGrantDetails } from '@/types/grant';

/**
 * Apply to an RFP: the workspace's start screen for a new proposal, with the
 * RFP handed over so it opens already picked, without asking the server for
 * what the page that called this has. The RFP page and the cards on the
 * homepage, /fund, My funding and profiles all start here; `page` says which
 * in the RFP funnel.
 */
export function applyToRfp({
  rfp,
  page,
  open,
  navigate,
}: {
  readonly rfp: SelectedGrantDetails;
  readonly page: 'rfp' | 'home' | 'my_funding' | 'fund' | 'profile';
  /** Whether the RFP is accepting proposals, for the funnel. */
  readonly open: boolean;
  readonly navigate: (href: string) => void;
}): void {
  AnalyticsService.logEvent(LogEvent.RFP_SUBMIT_PROPOSAL_CLICKED, {
    page,
    grant_id: rfp.id,
    open,
  });
  handOffRfp(rfp);
  navigate(workspaceHref(newDraftTarget('need_funding', rfp.id)));
}
