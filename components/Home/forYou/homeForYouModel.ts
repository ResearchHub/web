import {
  STARTER_UP_NEXT,
  type UpNextItem,
} from '@/components/Funding/dashboard/lib/myFundingModel';

/**
 * Something that happened that the user should know about: on their own RFPs
 * and proposals, or, when nothing has, on the site.
 */
export interface HomeUpdate {
  readonly key: string;
  readonly about: 'yours' | 'site';
  readonly actor: { readonly name: string; readonly image?: string };
  /** What they did, read after their name: "peer reviewed a proposal on your RFP". */
  readonly action: string;
  readonly title: string;
  readonly href: string;
  readonly amount?: string;
  readonly score?: number;
  readonly quote?: string;
  readonly timestamp: string;
  readonly actionLabel: string;
}

/** The top of a signed-in user's homepage. */
export type HomeForYouView =
  | { readonly kind: 'new' }
  | {
      readonly kind: 'member';
      readonly nextUp: UpNextItem;
      readonly update: HomeUpdate | null;
    };

/** Up next when nothing needs the user: back one of the open RFPs on this page. */
export const BACK_AN_RFP: UpNextItem = {
  key: 'back-an-rfp',
  tone: 'amber',
  icon: 'contribute',
  title: 'Back an open RFP',
  detail: 'Add to the pool of a question you care about. Scientists apply to it.',
  actionLabel: 'See open RFPs',
  href: '#open',
};

/** A new user's three ways in: fund a question, raise for research, back an RFP. */
export const WELCOME_STEPS: readonly UpNextItem[] = [...STARTER_UP_NEXT, BACK_AN_RFP];
