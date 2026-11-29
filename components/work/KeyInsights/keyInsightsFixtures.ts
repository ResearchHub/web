/**
 * `ai_peer_review` payloads in the shape of the option F contract
 * (`key_insight.items[]` with `state`, `source`, `checks`, …), for the
 * component tests and for trying the section locally before the backend
 * sends these fields. `plain` is today's API: no new fields at all.
 */

const texts = {
  s1: [
    'Works at the herd, with no lab',
    'A result in 40 minutes on the farm, which is what the RFP asks for.',
    'Aims',
  ],
  s2: [
    'Detects DNA, not antibodies',
    'Field tests on the market detect antibodies. This one detects the bacterium itself.',
    'Background',
  ],
  s3: [
    'Protocol and data will be open',
    'Protocol, primer sequences and data go to a public repository.',
    'Data sharing',
  ],
  w1: [
    'Reference test is not named',
    'Accuracy is measured against a test the proposal never names.',
    'Methods',
  ],
  w2: [
    'Budget leaves out field costs',
    'The $18,000 has no line for field sampling or culture confirmation.',
    'Budget',
  ],
  w3: [
    "Sample size isn't justified",
    '120 cattle in six herds, with no calculation showing that is enough.',
    'Study design',
  ],
  w4: [
    'No animal-use approval',
    'The proposal does not mention ethics approval for sampling cattle.',
    'Ethics',
  ],
  w5: [
    "Cross-reaction isn't tested",
    'Other mycobacteria are common in these herds and could trigger the test.',
    'Methods',
  ],
  w6: [
    'Herd conditions may skew results',
    'Six herds in one district may not represent the farms the test is meant for.',
    'Study design',
  ],
} as const;

type Key = keyof typeof texts;

const TLDR =
  'A 12-month field test of a low-cost CRISPR test for bovine tuberculosis, in six smallholder herds. ' +
  'The test is promising, but how accuracy is measured and the sample size need explaining.';

const lena = { id: 55, first_name: 'Lena', last_name: 'Vogel', profile_image: null };
const kwame = { id: 56, first_name: 'Kwame', last_name: 'Mensah', profile_image: null };

/** Today's item: only the fields the API sends now. */
function plainItem(key: Key, id: number, order: number) {
  const [label, description] = texts[key];
  return {
    id,
    item_type: key.startsWith('s') ? 'strength' : 'weakness',
    label,
    description,
    order,
  };
}

function item(key: Key, id: number, order: number, extra: Record<string, unknown> = {}) {
  return {
    ...plainItem(key, id, order),
    section: texts[key][2],
    state: 'clear',
    source: 'ai',
    source_comment_id: null,
    reviewer_question: null,
    bounty_id: null,
    checks: [],
    suggested_outcome: null,
    decided_by_id: null,
    decided_at: null,
    ...extra,
  };
}

const strengths = [item('s1', 1, 0), item('s2', 2, 1), item('s3', 3, 2)];

function review(keyInsight: Record<string, unknown>, extra: Record<string, unknown> = {}) {
  return {
    id: 7,
    status: 'completed',
    overall_rating: 'good',
    created_date: '2026-11-12T10:00:00Z',
    key_insight: {
      id: 3,
      status: 'completed',
      tldr: TLDR,
      created_date: '2026-11-12T10:05:00Z',
      updated_date: '2026-11-12T10:05:00Z',
      ...keyInsight,
    },
    ...extra,
  };
}

/** The AI's facts; "Asks" comes from the proposal's funding goal instead. */
export const FACTS = [
  { label: 'Runs', value: '12 months' },
  { label: 'Tests', value: '120 cattle' },
  { label: 'Team', value: '3 people' },
];

/** Today's API: no state, no sections, no facts. Every insight reads as clear. */
export const plainReview = review({
  items: [
    plainItem('s1', 1, 0),
    plainItem('s2', 2, 1),
    plainItem('s3', 3, 2),
    plainItem('w1', 4, 3),
    plainItem('w2', 5, 4),
    plainItem('w3', 6, 5),
    plainItem('w4', 7, 6),
  ],
});

/** Three weaknesses with reviewers through a $150 bounty; one review in so far. */
export const inReviewReview = review(
  {
    facts: FACTS,
    items: [
      ...strengths,
      item('w1', 4, 3, {
        state: 'in_review',
        bounty_id: 31,
        checks: [
          { comment_id: 901, user_id: 55, verdict: 'agree', note: 'Not named.', user: lena },
        ],
      }),
      item('w2', 5, 4),
      item('w3', 6, 5, { state: 'in_review', bounty_id: 31 }),
      item('w4', 7, 6),
      item('w6', 8, 7, { state: 'in_review', bounty_id: 31 }),
    ],
  },
  { is_assessed: false, template_key: 'field_study', template_label: 'Field study' }
);

/** After the award: two confirmed, one not confirmed, one added from a review. */
export const finalReview = review(
  {
    facts: FACTS,
    updated_date: '2026-11-19T09:00:00Z',
    items: [
      ...strengths,
      item('w1', 4, 3, {
        state: 'confirmed',
        bounty_id: 31,
        checks: [
          {
            comment_id: 901,
            user_id: 55,
            verdict: 'agree',
            note: 'Without culture confirmation the accuracy figures cannot be interpreted.',
            summary:
              'The test is never named; culture confirmation is needed to trust the accuracy figures.',
            user: lena,
          },
          {
            comment_id: 902,
            user_id: 56,
            verdict: 'partly',
            note: 'The test is named in the appendix, but how samples reach a lab is not.',
            summary: 'The test and how samples reach a lab should be stated.',
            user: kwame,
          },
        ],
      }),
      item('w2', 5, 4),
      item('w3', 6, 5, {
        state: 'confirmed',
        bounty_id: 31,
        checks: [
          {
            comment_id: 902,
            user_id: 56,
            verdict: 'agree',
            note: '120 animals will not support the specificity estimate.',
            summary:
              'About 12 positive animals cannot support the accuracy claims without a power calculation.',
            user: kwame,
          },
          // Answered on a review that was not awarded: no summary, so not shown.
          {
            comment_id: 903,
            user_id: 57,
            verdict: 'disagree',
            note: 'Enough for a first field study.',
            summary: null,
            user: { id: 57, first_name: 'Ana', last_name: 'Ruiz', profile_image: null },
          },
        ],
      }),
      item('w4', 7, 6),
      item('w6', 8, 7, {
        state: 'not_confirmed',
        bounty_id: 31,
        checks: [
          {
            comment_id: 901,
            user_id: 55,
            verdict: 'disagree',
            note: 'The six herds cover the farm types the RFP names.',
            summary: 'The six herds cover the farm types the RFP names.',
            user: lena,
          },
        ],
      }),
      item('w5', 9, 8, { state: 'confirmed', source: 'review', source_comment_id: 902 }),
      item('w1', 10, 9, { state: 'removed' }),
    ],
  },
  { is_assessed: true, template_key: 'field_study', template_label: 'Field study' }
);

export const KEY_INSIGHTS_FIXTURES = {
  plain: plainReview,
  review: inReviewReview,
  final: finalReview,
};
