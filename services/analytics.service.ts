import { User } from '@/types/user';
import * as amplitude from '@amplitude/analytics-browser';
import { sendGAEvent } from '@next/third-parties/google';
import ClaritySDK from '@microsoft/clarity';

export const LogEvent = {
  SIGNUP_PROMO_MODAL_OPENED: 'signup_promo_modal_opened',
  SIGNUP_PROMO_MODAL_CLOSED: 'signup_promo_modal_closed',
  AUTH_MODAL_OPENED: 'auth_modal_opened',
  AUTH_MODAL_CLOSED: 'auth_modal_closed',
  AUTH_VIA_GOOGLE_INITIATED: 'auth_via_google_initiated',
  SIGNUP_VIA_EMAIL_INITIATED: 'signup_via_email_initiated',
  LOGIN_VIA_EMAIL_INITIATED: 'login_via_email_initiated',
  SHARE_MODAL_OPENED: 'share_modal_opened',
  SHARE_MODAL_CLOSED: 'share_modal_closed',
  CLICKED_SHARE_VIA_LINKEDIN: 'clicked_share_via_linkedin',
  CLICKED_SHARE_VIA_X: 'clicked_share_via_x',
  CLICKED_SHARE_VIA_URL: 'clicked_share_via_url',
  CLICKED_SHARE_VIA_BLUESKY: 'clicked_share_via_bluesky',
  CLICKED_SHARE_VIA_QR_CODE: 'clicked_share_via_qr_code',
  CLICKED_SHARE_VIA_EMAIL: 'clicked_share_via_email',
  SIGNED_UP: 'signed_up',
  VOTE_ACTION: 'vote_action',
  FEED_ITEM_CLICKED: 'feed_item_clicked',
  FEED_ITEM_ABSTRACT_EXPANDED: 'feed_item_abstract_expanded',
  WORK_DOCUMENT_VIEWED: 'work_document_viewed',
  DOCUMENT_TAB_CLICKED: 'document_tab_clicked',
  // Fundraise contribution funnel events
  FUNDRAISE_CONTRIBUTION_AMOUNT_STEP: 'fundraise_contribution_amount_step',
  FUNDRAISE_CONTRIBUTION_PAYMENT_STEP: 'fundraise_contribution_payment_step',
  FUNDRAISE_CONTRIBUTION_PAYMENT_METHOD_SELECTED: 'fundraise_contribution_payment_method_selected',
  FUNDRAISE_CONTRIBUTION_PAYMENT_SUCCESSFUL: 'fundraise_contribution_payment_successful',
  FUNDRAISE_CONTRIBUTION_PAYMENT_ERROR: 'fundraise_contribution_payment_error',
  // Donor-advised funds are one payment option: `payment_method_selected`
  // carries `daf`, then the donor picks their DAF from a list. That pick
  // carries `daf_provider` (`ENDAOMENT` or a sponsor such as
  // `FIDELITY_CHARITABLE`) and the `payment_method` it becomes: `endaoment`
  // (paid now) or `daf_grant` (a grant they recommend at their sponsor).
  FUNDRAISE_CONTRIBUTION_DAF_PROVIDER_SELECTED: 'fundraise_contribution_daf_provider_selected',
  // Grants from another DAF, after picking a sponsor: the donor gets the grant
  // details, then says they recommended it. The money is on its way, not yet
  // paid. Both carry `sponsor`.
  FUNDRAISE_CONTRIBUTION_DAF_GRANT_STARTED: 'fundraise_contribution_daf_grant_started',
  FUNDRAISE_CONTRIBUTION_DAF_GRANT_RECOMMENDED: 'fundraise_contribution_daf_grant_recommended',
  // A wire, sent from the donor's bank with no record of its own: the donor opens the wire
  // screen, reveals the bank details, then says it's sent. Staff credit it by hand once it
  // reaches the fund.
  FUNDRAISE_CONTRIBUTION_WIRE_STARTED: 'fundraise_contribution_wire_started',
  FUNDRAISE_CONTRIBUTION_WIRE_DETAILS_REVEALED: 'fundraise_contribution_wire_details_revealed',
  FUNDRAISE_CONTRIBUTION_WIRE_SENT: 'fundraise_contribution_wire_sent',
  // The call offered on the DAF grant and wire screens; `from` says which.
  FUNDRAISE_CONTRIBUTION_CALL_BOOKING_OPENED: 'fundraise_contribution_call_booking_opened',
  // RFP application funnel: a landing page's buttons, the workspace start
  // screen it leads to, the first message, the draft, and the submission.
  // Every event carries `grant_id`; landing-page ones also carry `page`.
  RFP_FUND_CLICKED: 'rfp_fund_clicked',
  RFP_SUBMIT_PROPOSAL_CLICKED: 'rfp_submit_proposal_clicked',
  RFP_HOW_TO_APPLY_CLICKED: 'rfp_how_to_apply_clicked',
  RFP_APPLY_STARTED: 'rfp_apply_started',
  RFP_GUIDE_READ_CLICKED: 'rfp_guide_read_clicked',
  RFP_APPLY_MESSAGE_SENT: 'rfp_apply_message_sent',
  RFP_APPLY_DRAFT_CREATED: 'rfp_apply_draft_created',
  RFP_APPLICATION_SUBMITTED: 'rfp_application_submitted',
  // Homepage: what people do on /, from the hero down, on the visitor's landing page and
  // the member's homepage alike. components/Home/homeAnalytics.ts sends them and says
  // what each carries.
  HOME_LANDING_PAGE_VIEWED: 'home_landing_page_viewed',
  HOME_MEMBER_PAGE_VIEWED: 'home_member_page_viewed',
  HOME_PROMPT_STARTED: 'home_prompt_started',
  HOME_PROMPT_SUBMITTED: 'home_prompt_submitted',
  HOME_PROMPT_EMPTY: 'home_prompt_empty',
  HOME_CTA_CLICKED: 'home_cta_clicked',
  HOME_SECTION_VIEWED: 'home_section_viewed',
  HOME_CARD_OPENED: 'home_card_opened',
  HOME_CONTRIBUTE_CLICKED: 'home_contribute_clicked',
  HOME_TAB_SWITCHED: 'home_tab_switched',
  HOME_SORT_CHANGED: 'home_sort_changed',
  HOME_ACTIVITY_OPENED: 'home_activity_opened',
  // SciCon (/scicon): a talk started, with `talk` (its speaker's slug) and `from`
  // (`player`, the play button, or `card`, one of the talks below it); and a click
  // on the homepage's SciCon strip.
  SCICON_TALK_PLAYED: 'scicon_talk_played',
  SCICON_HOME_STRIP_CLICKED: 'scicon_home_strip_clicked',
  // Feedback sent from the Feedback button, with `page`, the path it was sent from. What
  // it says goes to the team only.
  FEEDBACK_SENT: 'feedback_sent',
} as const;

export type LogEventValue = (typeof LogEvent)[keyof typeof LogEvent];

type AnalyticsProvider = 'amplitude' | 'google';

class AnalyticsService {
  private static isInitialized: Record<AnalyticsProvider, boolean> = {
    amplitude: false,
    google: true, // No specific init needed for GA via next/third-parties
  };

  private static userId: string | null = null;

  static init(userId: string | null) {
    const apiKey = process.env.NEXT_PUBLIC_AMPLITUDE_API_KEY;
    if (!apiKey) {
      console.error('Amplitude API key not found.');
      return;
    }

    const paddedUserId = userId ? userId.toString().padStart(6, '0') : null;

    if (!this.isInitialized.amplitude) {
      try {
        // First time initialization

        amplitude.init(apiKey, paddedUserId || undefined, {
          serverUrl: process.env.NEXT_PUBLIC_AMPLITUDE_SERVER_URL,
          autocapture: {
            pageViews: true,
            sessions: true,
          },
        });
        this.isInitialized.amplitude = true;
      } catch (error) {
        console.error('Failed to initialize Amplitude:', error);
      }
    } else if (userId && this.userId !== userId) {
      try {
        // Already initialized but user ID changed - update the user ID
        amplitude.setUserId(paddedUserId ?? undefined);
      } catch (error) {
        console.error('Failed to set Amplitude user ID:', error);
      }
    }

    this.userId = paddedUserId;
  }

  static setUserId(userId: string | null) {
    this.init(userId || this.userId);
    if (!this.isInitialized.amplitude) {
      console.error('Amplitude not initialized before setting user ID.');
      return;
    }

    const paddedUserId = userId ? userId.toString().padStart(6, '0') : null;

    amplitude.setUserId(paddedUserId ?? undefined);
  }

  static setUserProperties(userProperties: { user_id: string | null } & Record<string, any>) {
    this.init(userProperties.user_id || this.userId);
    if (!this.isInitialized.amplitude) {
      console.error('Amplitude not initialized before setting user properties.');
      return;
    }
    const identify = new amplitude.Identify();
    Object.entries(userProperties).forEach(([key, value]) => {
      identify.set(key, value);
    });
    amplitude.identify(identify);

    const clarityUserId = userProperties.user_id || this.userId;
    if (clarityUserId && typeof globalThis.window?.clarity === 'function') {
      ClaritySDK.identify(clarityUserId);
    }
  }

  static async logEvent(
    eventName: LogEventValue,
    eventProperties?: Record<string, any>,
    providers: AnalyticsProvider[] = ['amplitude', 'google']
  ) {
    this.init(this.userId);
    const promises = [];
    for (const provider of providers) {
      switch (provider) {
        case 'amplitude':
          if (!this.isInitialized.amplitude) {
            console.error('Amplitude not initialized before logging event.');
            continue;
          }
          const result = amplitude.logEvent(eventName, eventProperties);
          if (result?.promise) {
            promises.push(result.promise);
          }
          break;
        case 'google':
          if (process.env.GA_MEASUREMENT_ID) {
            sendGAEvent({ event: eventName, ...eventProperties });
          }
          break;
        default:
          // Using type-exhaustiveness to ensure we handle all cases.
          const _exhaustiveCheck: never = provider;
          return _exhaustiveCheck;
      }
    }
    await Promise.all(promises);
  }

  static async logEventWithUserProperties(
    eventName: LogEventValue,
    eventProperties?: Record<string, any>,
    user?: User | null,
    providers: AnalyticsProvider[] = ['amplitude', 'google']
  ) {
    const userProperties = {
      user_id: user?.id?.toString(),
      author_id: user?.authorProfile?.id?.toString(),
      editor: user?.authorProfile?.isHubEditor,
      moderator: user?.moderator,
    };
    await this.logEvent(
      eventName,
      {
        ...eventProperties,
        ...userProperties,
      },
      providers
    );
  }

  static async logSignedUp(
    provider: 'google' | 'credentials',
    additionalProperties?: Record<string, any>
  ) {
    await this.logEvent(LogEvent.SIGNED_UP, {
      ...additionalProperties,
      provider: provider,
    });
  }

  static clearUserSession() {
    this.init(this.userId);
    if (!this.isInitialized.amplitude) {
      console.error('Amplitude not initialized before clearing user session.');
      return;
    }

    this.userId = null;
    amplitude.reset();
  }
}

export default AnalyticsService;
