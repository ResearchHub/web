'use client';

import { useMemo } from 'react';
import { useUser } from '@/contexts/UserContext';
import AnalyticsService, { LogEvent, type LogEventValue } from '@/services/analytics.service';

/** The homepage's links and buttons that lead somewhere other than a card. */
export type HomeCta = 'see_all_rfps' | 'see_all_proposals';

export type HomeSection = 'open_funding';
export type HomeCardKind = 'rfp' | 'proposal';
/** The tabs over the cards: open RFPs, and proposals raising now. */
export type HomeTab = 'rfps' | 'proposals';
export type HomeAssurance = 'tax_deductible' | 'daf_eligible';

/**
 * Every event the homepage sends, and what each one carries. Each also says
 * whether the person was signed in when it happened: a visitor who later signs
 * up has their earlier events joined to their account, so the user id cannot
 * tell the two apart afterwards. Contribute and Apply on an RFP card also send
 * the RFP funnel's events, with `page: 'home'`.
 */
function homeEvents(signedIn: boolean) {
  const log = (event: LogEventValue, properties?: Record<string, unknown>) =>
    void AnalyticsService.logEvent(event, { ...properties, signed_in: signedIn });

  return {
    /** A signed-out visitor got the landing page: Page Viewed on `/` counts members too. */
    landingPageViewed: () => log(LogEvent.HOME_LANDING_PAGE_VIEWED),
    promptStarted: () => log(LogEvent.HOME_PROMPT_STARTED),
    /** Sent on Draft it, before a visitor is asked to sign in. */
    promptSubmitted: (usedExample: boolean, length: number) =>
      log(LogEvent.HOME_PROMPT_SUBMITTED, { used_example: usedExample, length }),
    ctaClicked: (cta: HomeCta) => log(LogEvent.HOME_CTA_CLICKED, { cta }),
    sectionViewed: (section: HomeSection) => log(LogEvent.HOME_SECTION_VIEWED, { section }),
    /** `id`: the post's, as on the page it opens; `position`: from 0, in the order shown. */
    cardOpened: (kind: HomeCardKind, id: number, position: number) =>
      log(LogEvent.HOME_CARD_OPENED, { kind, id, position }),
    /** Contribute on a card, before the panel asks for an amount. Same `id` and `position`. */
    contributeClicked: (kind: HomeCardKind, id: number, position: number) =>
      log(LogEvent.HOME_CONTRIBUTE_CLICKED, { kind, id, position }),
    /** A tooltip beside Draft it opened; once per kind per visit. */
    assuranceViewed: (assurance: HomeAssurance) =>
      log(LogEvent.HOME_ASSURANCE_VIEWED, { assurance }),
    tabSwitched: (to: HomeTab) => log(LogEvent.HOME_TAB_SWITCHED, { to }),
    /** `tab`: which list was sorted, since both offer Newest. */
    sortChanged: (tab: HomeTab, sort: string) => log(LogEvent.HOME_SORT_CHANGED, { tab, sort }),
    /** `to`: the kind of page the row led to, from its path: author, proposal, paper, ... */
    activityOpened: (href: string) =>
      log(LogEvent.HOME_ACTIVITY_OPENED, { to: href.split('/')[1] || 'home' }),
  };
}

export function useHomeAnalytics() {
  const signedIn = useUser().user != null;
  return useMemo(() => homeEvents(signedIn), [signedIn]);
}
