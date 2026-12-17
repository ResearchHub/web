import type { RfpKind } from './content';
import type { Cut } from './shapes';

/**
 * The real RFPs on the page. Their titles, goals, prizes, deadlines and the
 * parts a submission needs are the calls' own (see `app/consciousness/data`
 * and `app/lostlight/data`). The steps follow one of them; its splits, the
 * researchers, the fit and its amounts as a prize are examples, and the page
 * says so.
 */

export type ExampleId = 'consciousness' | 'lostlight';

/** First, second and third place. */
export type Places = readonly [number, number, number];

/** A real RFP under the square on a funder's first screen, and its preview on the square. */
export interface ShownRfp {
  readonly id: ExampleId;
  /** Its post, to find it in the live feed. */
  readonly postId: number;
  /** Short, in the row under the square. */
  readonly name: string;
  /** In full, on its preview. */
  readonly title: string;
  readonly href: string;
  readonly kind: RfpKind;
  /** Its money and timing in a few words, as the call states them. */
  readonly facts: readonly string[];
  /** What a prize pays its three places. */
  readonly prizes?: Places;
  /**
   * Whether its preview names the organisation behind it (from the feed). Not
   * for ResearchHub Foundation's calls: it would read as funding our own work.
   */
  readonly named: boolean;
  /** One line on what it is after, from its own page. */
  readonly description: string;
}

const CONSCIOUSNESS: ShownRfp = {
  id: 'consciousness',
  postId: 33852,
  name: 'Consciousness',
  title: 'How does consciousness arise?',
  href: '/consciousness',
  kind: 'open',
  named: false,
  description: 'Experiments and theory on how consciousness arises, quantum or not.',
  // No deadline is set: the RFP page reads "Open · rolling review".
  facts: ['$1M goal', '$50k–$250k a proposal', 'Rolling review'],
};

const LOST_LIGHT: ShownRfp = {
  id: 'lostlight',
  postId: 32931,
  name: 'Lost Light',
  title: 'Lost Light: The Sky Before Satellites',
  href: '/lostlight',
  kind: 'prize',
  named: true,
  description:
    'In 1950 a glass plate caught nine points of light seen on no other picture of that sky.',
  facts: ['$150K in three prizes', 'Submit by 15 Jan 2027'],
  prizes: [75_000, 50_000, 25_000],
};

/** One of each kind: an open call and a prize. */
export const SHOWN_RFPS: readonly ShownRfp[] = [CONSCIOUSNESS, LOST_LIGHT];

/**
 * What the feed lacks for other open RFPs: a line on what each is after, and
 * its timing, from its own page (`app/bpc157`, `app/knots`). Its money and
 * funders come from the feed.
 */
export const RFP_NOTES: Readonly<
  Record<number, { readonly description: string; readonly facts: readonly string[] }>
> = {
  33941: {
    description: 'Independent experiments on its benefits, and the risks that could limit them.',
    facts: ['One well-designed study is enough'],
  },
  33889: {
    description:
      'Some knots in the body hold for years and let go in seconds. No one has recorded that moment.',
    facts: ['Letters read as they arrive'],
  },
};

/** Three pieces of a budget or of a document, and what the whole is worth, if anything. */
export interface Pieces {
  readonly labels: readonly [string, string, string];
  readonly budget: number | null;
  readonly cut: Cut;
  /** Under the square: what is real and what is an example, if it needs saying. */
  readonly note?: string;
}

/** What the box that points at a square says: what it is, and how well it fits. */
export interface Candidate {
  readonly fit: number;
  readonly name: string;
  readonly lines: readonly string[];
}

/** The real RFP the steps follow, and the examples on it. */
export interface RealRfp extends ShownRfp {
  /** A funder's strategy as an open call: what the money is split between. */
  readonly plan: Pieces & { readonly budget: number };
  /** The same call as a prize, the Plan step's other kind: what each place would pay. */
  readonly asPrize: { readonly amounts: Places; readonly note: string };
  /** One of the researchers the agents found. */
  readonly researcher: Candidate;
  /**
   * Who else the agents found: the next two (the other bright squares), then
   * weaker fits, shown on the rest of the field on hover.
   */
  readonly others: readonly Candidate[];
  /** The RFP, as a scientist finds it. */
  readonly rfp: Candidate;
  /** A scientist's proposal to it. */
  readonly proposal: Pieces;
}

/** Half, three tenths and a fifth. */
const HALF: Cut = { across: 0.5, down: 0.6 };

export const EXAMPLE: RealRfp = {
  ...CONSCIOUSNESS,
  plan: {
    labels: ['Anesthesia', 'Quantum states in microtubules', 'Machine consciousness'],
    // The call's goal.
    budget: 1_000_000,
    cut: HALF,
  },
  asPrize: {
    // The same goal, cut as the split is: a half, three tenths and a fifth.
    amounts: [500_000, 300_000, 200_000],
    note: 'The same call as a prize. The amounts are an example.',
  },
  researcher: {
    fit: 94,
    name: 'University of Edinburgh',
    lines: ['Neuroscience', '31 papers, 4 on anesthesia', 'Reran 2 published results'],
  },
  others: [
    {
      fit: 90,
      name: 'Anesthesiology lab, US',
      lines: ['Anesthesia and awareness', '22 papers on anesthetic depth', 'Runs EEG in surgery'],
    },
    {
      fit: 87,
      name: 'Physics group, UK',
      lines: ['Quantum biology', '14 papers on microtubules', 'Has a cryo-microscope'],
    },
    {
      fit: 76,
      name: 'Cognitive science lab, Netherlands',
      lines: ['Perception and attention', '40 papers, 2 on anesthesia', 'Mostly theory'],
    },
    {
      fit: 71,
      name: 'Machine learning team, US',
      lines: ['AI models', '9 papers on model self-report', 'No lab experiments'],
    },
    {
      fit: 66,
      name: 'Sleep research centre, Germany',
      lines: ['Sleep and dreaming', '27 papers, none on microtubules', 'Large patient group'],
    },
    {
      fit: 61,
      name: 'Philosophy department, Australia',
      lines: ['Philosophy of mind', '18 papers on theories', 'Would need a lab partner'],
    },
  ],
  rfp: {
    fit: 92,
    name: CONSCIOUSNESS.title,
    lines: ['$1M goal', '$50k–$250k a proposal'],
  },
  proposal: {
    labels: ['Rerun the anesthesia study', 'Add a sceptic’s lab', 'Share all the data'],
    budget: 150_000,
    cut: HALF,
    note: 'The budget is an example.',
  },
};

export const dollars = (amount: number) => `$${amount.toLocaleString('en-US')}`;
