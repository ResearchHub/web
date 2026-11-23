import type { HomeForYouView } from '../forYou/homeForYouModel';
import { BACK_AN_RFP } from '../forYou/homeForYouModel';

/** How the top of the homepage looks to one kind of user, with made-up data. */
export interface HomePreview {
  readonly label: string;
  readonly firstName: string;
  /** `null`: signed out. Built when shown, so its times are counted from then. */
  readonly view: () => HomeForYouView | null;
}

const HOUR_MS = 60 * 60 * 1000;
const hoursAgo = (hours: number) => new Date(Date.now() - hours * HOUR_MS).toISOString();

const SAMPLE_RFP = 'Gut microbiome and sleep in shift workers';
const SAMPLE_PROPOSAL = 'Shift timing and the gut: a 12-week cohort';

export const HOME_PREVIEWS = {
  visitor: { label: 'Visitor', firstName: '', view: () => null },
  new: { label: 'New user', firstName: 'Sam', view: () => ({ kind: 'new' }) },
  funder: {
    label: 'Funder',
    firstName: 'Sam',
    view: () => ({
      kind: 'member',
      nextUp: {
        key: 'preview-rfp-new',
        tone: 'blue',
        icon: 'inbox',
        title: '3 new proposals on your RFP',
        detail: `${SAMPLE_RFP} · 7 proposals in, closes in 12 days`,
        actionLabel: 'Review proposals',
        href: '/my-funding',
      },
      update: {
        key: 'preview-review',
        about: 'yours',
        actor: { name: 'Priya Raman' },
        action: 'peer reviewed a proposal on your RFP',
        score: 4.5,
        title: SAMPLE_PROPOSAL,
        quote: 'Clear aims and a realistic cohort. The sequencing budget looks thin.',
        href: '/my-funding',
        timestamp: hoursAgo(2),
        actionLabel: 'Read the review',
      },
    }),
  },
  'funder-closing': {
    label: 'Funder, RFP closing',
    firstName: 'Sam',
    view: () => ({
      kind: 'member',
      nextUp: {
        key: 'preview-rfp-closing',
        tone: 'amber',
        icon: 'clock',
        title: 'Your RFP closes in 3 days',
        detail: `${SAMPLE_RFP} · 7 proposals in`,
        actionLabel: 'Open',
        href: '/my-funding',
      },
      update: {
        key: 'preview-pool',
        about: 'yours',
        actor: { name: 'Ana Okafor' },
        action: 'added to the pool of your RFP',
        amount: '+$2,000',
        title: SAMPLE_RFP,
        href: '/my-funding',
        timestamp: hoursAgo(5),
        actionLabel: 'Open RFP',
      },
    }),
  },
  scientist: {
    label: 'Scientist, raising',
    firstName: 'Sam',
    view: () => ({
      kind: 'member',
      nextUp: {
        key: 'preview-own-soon',
        tone: 'green',
        icon: 'clock',
        title: '$1,240 to go in 6 days',
        detail: `${SAMPLE_PROPOSAL} · 76% raised by 9 funders`,
        actionLabel: 'Open',
        href: '/my-funding',
      },
      update: {
        key: 'preview-contribution',
        about: 'yours',
        actor: { name: 'Marcus Chen' },
        action: 'contributed to your proposal',
        amount: '+$500',
        title: SAMPLE_PROPOSAL,
        href: '/my-funding',
        timestamp: hoursAgo(1),
        actionLabel: 'Open proposal',
      },
    }),
  },
  funded: {
    label: 'Scientist, funded',
    firstName: 'Sam',
    view: () => ({
      kind: 'member',
      nextUp: {
        key: 'preview-own-update',
        tone: 'amber',
        icon: 'update',
        title: 'Your funders last heard from you 34 days ago',
        detail: `${SAMPLE_PROPOSAL} · 12 funders`,
        actionLabel: 'Post an update',
        href: '/my-funding',
      },
      update: {
        key: 'preview-own-review',
        about: 'yours',
        actor: { name: 'Lena Ortiz' },
        action: 'peer reviewed your proposal',
        score: 4,
        title: SAMPLE_PROPOSAL,
        quote: 'Strong pilot data. I would like to see the plan for dropouts.',
        href: '/my-funding',
        timestamp: hoursAgo(20),
        actionLabel: 'Read the review',
      },
    }),
  },
  quiet: {
    label: 'Nothing pressing',
    firstName: 'Sam',
    view: () => ({
      kind: 'member',
      nextUp: BACK_AN_RFP,
      update: {
        key: 'preview-site',
        about: 'site',
        actor: { name: 'Athena Lab' },
        action: 'opened an RFP for',
        amount: '$40,000',
        title: 'Low-cost tests for microplastics in tap water',
        href: '/fund',
        timestamp: hoursAgo(3),
        actionLabel: 'See the RFP',
      },
    }),
  },
} as const satisfies Record<string, HomePreview>;

export type HomePreviewKey = keyof typeof HOME_PREVIEWS;

export const isHomePreviewKey = (key: string | undefined): key is HomePreviewKey =>
  key != null && Object.hasOwn(HOME_PREVIEWS, key);
