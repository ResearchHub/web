'use client';

import { createContext, useContext, useMemo } from 'react';
import { useUser } from '@/contexts/UserContext';
import AnalyticsService, { LogEvent, type LogEventValue } from '@/services/analytics.service';
import type { HomeAudience } from './homeLayout';

/** The homepage's links and buttons that lead somewhere other than a card. */
export type HomeCta =
  | 'see_all_rfps'
  | 'see_all_proposals'
  // Under a visitor's headline, opens the welcome card.
  | 'learn_more'
  // The closing band's button.
  | 'sign_up';

export type HomeSection = 'open_funding' | 'proposals';
export type HomeCardKind = 'rfp' | 'proposal';
/**
 * The homepage's two lists of cards, open RFPs and proposals raising now, and
 * the landing page's two sides, for funders and for scientists.
 */
export type HomeTab = 'rfps' | 'proposals' | 'funders' | 'scientists';

/** Amplitude cuts a string property value at 1024 characters. */
const PROMPT_MAX_CHARS = 1000;

/**
 * Where an event came from: one of the two homepages, the Square at `/start`,
 * or the prompt under the top bar's +, which is on every page.
 */
export type EventAudience = HomeAudience | 'start' | 'top_bar';

/** Where its parts are. HomePage, the Square and the top bar's + set it for everything under them. */
export const HomeAudienceContext = createContext<EventAudience>('visitor');

/**
 * Every event the homepage sends, and what each one carries. Each also says
 * where it came from (`audience`: `visitor` for the landing page, `member`
 * for the members' homepage, `start` for the Square at `/start`, `top_bar`
 * for the prompt under the top bar's +) and whether the person was signed in
 * when it happened: a visitor who later signs up has their earlier events
 * joined to their account, so the user id cannot tell the two apart
 * afterwards. Contribute and Apply on an RFP card also send the RFP funnel's
 * events, with `page: 'home'`.
 */
function homeEvents(audience: EventAudience, signedIn: boolean) {
  const log = (event: LogEventValue, properties?: Record<string, unknown>) =>
    void AnalyticsService.logEvent(event, { ...properties, audience, signed_in: signedIn });

  return {
    /** A signed-out visitor got the landing page: Page Viewed on `/` counts members too. */
    landingPageViewed: () => log(LogEvent.HOME_LANDING_PAGE_VIEWED),
    /** A member got their homepage, once a page load: what the members' other events are rates of. */
    memberPageViewed: () => log(LogEvent.HOME_MEMBER_PAGE_VIEWED),
    promptStarted: () => log(LogEvent.HOME_PROMPT_STARTED),
    /**
     * Sent on Draft it, before a visitor is asked to sign in; a member goes
     * straight to the draft. `prompt` is what they typed, cut to Amplitude's
     * limit for a property value; `length` is the whole text's.
     */
    promptSubmitted: (prompt: string, tab?: HomeTab) =>
      log(LogEvent.HOME_PROMPT_SUBMITTED, {
        prompt: prompt.slice(0, PROMPT_MAX_CHARS),
        length: prompt.length,
        // The landing page's side the prompt was sent from.
        ...(tab ? { tab } : {}),
      }),
    /** Draft it with nothing typed: the box asks for a question instead. */
    promptEmpty: () => log(LogEvent.HOME_PROMPT_EMPTY),
    ctaClicked: (cta: HomeCta) => log(LogEvent.HOME_CTA_CLICKED, { cta }),
    sectionViewed: (section: HomeSection) => log(LogEvent.HOME_SECTION_VIEWED, { section }),
    /** `id`: the post's, as on the page it opens; `position`: from 0, in the order shown. */
    cardOpened: (kind: HomeCardKind, id: number, position: number) =>
      log(LogEvent.HOME_CARD_OPENED, { kind, id, position }),
    /** Contribute on a card, before the panel asks for an amount. Same `id` and `position`. */
    contributeClicked: (kind: HomeCardKind, id: number, position: number) =>
      log(LogEvent.HOME_CONTRIBUTE_CLICKED, { kind, id, position }),
    /** The hero, or the top bar's +, switched to the funders' or the scientists' side. */
    tabSwitched: (tab: HomeTab) => log(LogEvent.HOME_TAB_SWITCHED, { tab }),
    /** `tab`: which list was sorted, since both offer Newest. */
    sortChanged: (tab: HomeTab, sort: string) => log(LogEvent.HOME_SORT_CHANGED, { tab, sort }),
    /** `to`: the kind of page the row led to, from its path: author, proposal, paper, ... */
    activityOpened: (href: string) =>
      log(LogEvent.HOME_ACTIVITY_OPENED, { to: href.split('/')[1] || 'home' }),
  };
}

/**
 * The homepage's events, tagged with the homepage the caller is on. HomePage,
 * which sets that for the parts under it, passes its own `audience`.
 */
export function useHomeAnalytics(audience?: EventAudience) {
  const signedIn = useUser().user != null;
  const fromPage = useContext(HomeAudienceContext);
  const page = audience ?? fromPage;
  return useMemo(() => homeEvents(page, signedIn), [page, signedIn]);
}
