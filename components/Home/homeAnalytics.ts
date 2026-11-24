import AnalyticsService, { LogEvent, type LogEventValue } from '@/services/analytics.service';

/** Which homepage someone got: the visitor's hero, a member's greeting, or what is for them. */
export type HomeView = 'visitor' | 'greeting' | 'new' | 'member';

/** The homepage's links and buttons that lead somewhere other than a card. */
export type HomeCta =
  | 'browse_funding'
  | 'start_proposal'
  | 'give_daf'
  | 'see_all_rfps'
  | 'see_all_proposals';

export type HomeSection = 'open_funding' | 'proposals';

const log = (event: LogEventValue, properties?: Record<string, unknown>) =>
  void AnalyticsService.logEvent(event, properties);

/**
 * Every event the homepage sends, and what each one carries. Contribute and
 * Apply on an RFP card send the RFP funnel's own events, with `page: 'home'`.
 */
export const homeAnalytics = {
  viewed: (view: HomeView) => log(LogEvent.HOME_VIEWED, { view }),
  sideSwitched: (to: 'funders' | 'scientists') => log(LogEvent.HOME_SIDE_SWITCHED, { to }),
  promptStarted: () => log(LogEvent.HOME_PROMPT_STARTED),
  promptSubmitted: (usedExample: boolean, length: number) =>
    log(LogEvent.HOME_PROMPT_SUBMITTED, { used_example: usedExample, length }),
  ctaClicked: (cta: HomeCta) => log(LogEvent.HOME_CTA_CLICKED, { cta }),
  sectionViewed: (section: HomeSection) => log(LogEvent.HOME_SECTION_VIEWED, { section }),
  /** `id`: the post's, as on the page it opens; `position`: from 0, in the order shown. */
  cardOpened: (kind: 'rfp' | 'proposal', id: number, position: number) =>
    log(LogEvent.HOME_CARD_OPENED, { kind, id, position }),
  sortChanged: (sort: string) => log(LogEvent.HOME_SORT_CHANGED, { sort }),
  /** `to`: the kind of page the row led to, from its path: author, proposal, paper, ... */
  activityOpened: (href: string) =>
    log(LogEvent.HOME_ACTIVITY_OPENED, { to: href.split('/')[1] || 'home' }),
};
