import type { RfpGuide } from '@/components/AIMode/rfpGuide';

/**
 * The page's words. Everything here is the funder's call, shortened: the RFP
 * post's text and the project's own site (https://ejhong.github.io/knots/),
 * read on 24 November 2026. Nothing is added to it. Where the funder hedges
 * ("as far as is known", "might", "it is hoped"), the page keeps the hedge.
 * Live facts (whether the call is open, how many letters) come from the RFP
 * (`rfp.ts`).
 *
 * The page does not link to the project's site: what a reader needs from it
 * (the seven accounts, each study's detail) is here. References to other
 * people's published work keep their links.
 */

/* Seven explanations -------------------------------------------------------- */

/**
 * The seven accounts of what a knot is, each in the project's own words
 * (its Hypotheses page): where it puts the knot, and what a recording at the
 * moment of release would show on that account. `trace` names the shape
 * `Trace` draws for it; the shapes are illustrative, not measurements.
 */
export interface Explanation {
  id: string;
  name: string;
  /** Who proposed it, and when. */
  from: string;
  claim: string;
  where: string;
  /** What is recorded, and what it would do at a release. */
  measure: string;
  shows: string;
  trace: 'flood' | 'slow-rise' | 'slow-fall' | 'unstick' | 'dip' | 'silence' | 'flat';
  /**
   * The same account for a general reader, in our words and not the
   * project's: a plain name, a short one for a tab, what the account says,
   * an everyday likeness ("Like ...") and what would happen when a knot
   * lets go. The likenesses are aids, not claims the accounts make.
   */
  plain: { name: string; short: string; says: string; like: string; after: string };
}

export const EXPLANATIONS: Explanation[] = [
  {
    id: 'perforators',
    name: 'Perforators',
    from: 'This project’s proposal · 2026',
    claim: 'A small artery held shut by its own wall, where it pierces the fascia.',
    where: 'At the fascia, on its vessels',
    measure: 'Skin blood flow at the spot',
    shows: 'Flow floods in',
    trace: 'flood',
    plain: {
      name: 'A pinched blood vessel',
      short: 'Pinched vessel',
      says: 'A tiny artery squeezes itself shut at the point where it passes through the fascia, the tough wrapping under the skin. The skin above it goes short of blood.',
      like: 'a kinked garden hose',
      after: 'The vessel opens and blood rushes back in.',
    },
  },
  {
    id: 'latch',
    name: 'Vascular latch',
    from: 'Johnson · 2023',
    claim: 'Smooth muscle around a small artery, latched: a held prediction.',
    where: 'Anywhere there are small arteries',
    measure: 'Blood flow at the spot',
    shows: 'Flow rises slowly',
    trace: 'slow-rise',
    plain: {
      name: 'A clamped blood vessel',
      short: 'Clamped vessel',
      says: 'The ring of muscle around a small artery locks tight and stays that way. It could happen anywhere small arteries run.',
      like: 'a clamp left on a hose',
      after: 'The grip eases and blood flow creeps back up.',
    },
  },
  {
    id: 'trigger',
    name: 'Trigger points',
    from: 'Travell · Simons · 1983–2004',
    claim: 'A contraction knot in a taut band of muscle, at an overactive motor endplate.',
    where: 'In muscle, where its nerve enters',
    measure: 'Stiffness in the muscle',
    shows: 'Stiffness falls',
    trace: 'slow-fall',
    plain: {
      name: 'A tiny cramp in a muscle',
      short: 'Muscle cramp',
      says: 'A small patch of muscle fibres stays clenched, making a tight band with a lump in it.',
      like: 'a snag pulled tight in a rope',
      after: 'The lump softens and the muscle loosens.',
    },
  },
  {
    id: 'densification',
    name: 'Densification',
    from: 'Stecco · 2011',
    claim: 'Hyaluronan between the fascial layers turned viscous, so the layers stop gliding.',
    where: 'In the gliding layer',
    measure: 'Sliding between the layers',
    shows: 'The layers slide again',
    trace: 'unstick',
    plain: {
      name: 'Layers stuck together',
      short: 'Sticky layers',
      says: 'The slippery fluid between the body’s sliding layers turns thick and gluey, so the layers stop gliding over each other.',
      like: 'honey between two plates',
      after: 'The layers start sliding again.',
    },
  },
  {
    id: 'nerves',
    name: 'Nerves',
    from: 'Quintner · Cohen · 1994',
    claim: 'A sensitised nerve and its sheath, not a lesion in muscle.',
    where: 'Fixed points, where nerves pierce the fascia',
    measure: 'Firing in the nerve',
    shows: 'The nerve’s firing falls',
    trace: 'dip',
    plain: {
      name: 'An irritated nerve',
      short: 'Irritated nerve',
      says: 'A nerve and its sleeve turn over-sensitive where the nerve passes through the fascia. The muscle itself is fine.',
      like: 'a smoke alarm that goes off at toast',
      after: 'The nerve calms down and fires less.',
    },
  },
  {
    id: 'motor',
    name: 'Motor switch',
    from: 'Johansson · Sojka; Heckman · Gorassini · 1991–2024',
    claim: 'A few motor units that switch on under stress and stay on.',
    where: 'In muscle, switched from the spinal cord',
    measure: 'One motor unit, by surface EMG',
    shows: 'A motor unit falls silent',
    trace: 'silence',
    plain: {
      name: 'A muscle switch stuck on',
      short: 'Stuck switch',
      says: 'Under stress, a few muscle fibres are switched on from the spinal cord and never switched off.',
      like: 'a light left on',
      after: 'The fibres switch off and go quiet.',
    },
  },
  {
    id: 'perception',
    name: 'Perception',
    from: 'Clinical medicine',
    claim:
      'No special structure: the spinal cord and brain turn ordinary signals into a felt knot.',
    where: 'In the spinal cord and brain',
    measure: 'Any instrument, at the spot',
    shows: 'Nothing in the tissue',
    trace: 'flat',
    plain: {
      name: 'A feeling made by the brain',
      short: 'Made by the brain',
      says: 'Nothing unusual is in the tissue. The spinal cord and brain turn ordinary signals into the feeling of a knot.',
      like: 'feeling your phone buzz when it didn’t',
      after: 'Nothing changes at the spot itself.',
    },
  },
];

/* The studies --------------------------------------------------------------- */

export interface Study {
  n: number;
  title: string;
  /** What the study would do. */
  idea: string;
  /** What it might show. */
  shows: string;
  /** What it likely needs. */
  needs: string[];
}

/**
 * Eleven ideas, in the order they build on one another, not by importance.
 * Each is the funder's own entry, shortened: what the study would do, what
 * it might show and what it likely needs. The page carries these itself and
 * does not send readers to the project's site for them.
 *
 * The call lists thirteen. Its last two are on a second question, runaway
 * release, which this page leaves out on purpose, along with the call's
 * section on it.
 */
export const STUDIES: Study[] = [
  {
    n: 1,
    title: 'What people who foam-roll feel',
    idea: 'People who foam-roll, or otherwise work on their own bodies, might be asked what they feel, in their own words and then with set questions: whether they feel knots, as distinct bumps or broad, dull areas; how they release them; what follows.',
    shows:
      'How much experience differs, and how common a felt release is. It would tell later studies what to ask and whom to recruit.',
    needs: ['A survey and interview researcher', 'Many people who foam-roll, and bodyworkers'],
  },
  {
    n: 2,
    title: 'Whether another hand can feel a knot',
    idea: 'People who say they feel knots might mark them twice, an hour apart, while two examiners mark what they find by touch, all blind to each other’s marks. Do they agree?',
    shows:
      'Whether a knot its owner feels can be felt by others too. If not, later studies would have to rely on owners’ own marks.',
    needs: [
      'People who feel their own knots (study 1)',
      'Two examiners, such as bodyworkers',
      'Simple blind tests',
    ],
  },
  {
    n: 3,
    title: 'What an instrument finds where a knot is felt',
    idea: 'At felt knots and at matched spots nearby, instruments might look, blind to which is which, twice: while the knots hold, and after release. A thermal camera could watch the skin rewarm after mild cold.',
    shows:
      'Whether an instrument can see anything at a felt knot, and what. If it can, later studies need not depend on who can feel one.',
    needs: [
      'Ultrasound with colour Doppler and elastography',
      'A pencil Doppler',
      'A thermal camera',
      'People who feel their own knots (studies 1 and 2)',
    ],
  },
  {
    n: 4,
    title: 'Catch a knot as it lets go',
    idea: 'People who can release knots at will might do so in a laboratory while instruments record the tissue and the breath. A button could mark each felt release; a knot-free spot, pressed alike, is the sham.',
    shows:
      'Each of the seven ideas would leave a different trace, so a recording might begin to sort releases by kind, and show whether the feeling that follows comes without a roller’s pain.',
    needs: [
      'A laboratory with ultrasound and EMG or skin-flow imaging, and a capnograph',
      'A few skilled practitioners (study 1)',
      'Ethics review',
    ],
  },
  {
    n: 5,
    title: 'Where knots sit',
    idea: 'Examiners, or people who can isolate their own knots, might mark them over a region of the body. Someone blind to the marks might map the perforators, the small arteries that pierce the fascia, before and after release. The marks could then be set against each map, and against chance.',
    shows:
      'Whether knots sit at perforators, and in what state. Perhaps the cheapest test of the perforator hypothesis: an afternoon’s work.',
    needs: [
      'Examiners, or people who can isolate their own knots',
      'A pencil Doppler or thermal camera',
      'A statistician',
    ],
  },
  {
    n: 6,
    title: 'Whether knots grow with age',
    idea: 'Knots might be counted and sized from childhood to old age, and in the same people over years, by owners, examiners and whichever instrument proves best.',
    shows:
      'Whether knots grow and multiply with age, and whether children are nearly free of them. The seven ideas differ here.',
    needs: ['Examiners or an instrument (studies 2 and 3)', 'A statistician'],
  },
  {
    n: 7,
    title: 'What is already recorded',
    idea: 'Trigger-point laboratories hold ultrasound, Doppler and elastography of the spots they examine, and surgeons map a skin flap’s perforators before moving it. Both records could be read again.',
    shows:
      'A first look, for the cost of the analysis: whether a perforator runs beneath the spot, which layer a bump lies in, and whether the layers glide.',
    needs: [
      'Access to existing recordings',
      'Someone who reads musculoskeletal ultrasound',
      'A plastic surgery unit’s maps and operative records',
    ],
  },
  {
    n: 8,
    title: 'What cadavers show',
    idea: 'Records and tissue from dissections and post-mortem examinations could be read again for clues. Cadavers could also be examined where knots are commonly reported (hips, shoulders, upper back) and where they seldom are.',
    shows:
      'Whether anything structural marks the places where knots are common. It could not show that a given spot was a knot.',
    needs: [
      'An anatomist or pathologist',
      'Existing records and tissue, or a body donation programme',
      'Ethics review',
    ],
  },
  {
    n: 9,
    title: 'Whether animals have knots',
    idea: 'Veterinarians and animal bodyworkers might be asked whether and where they find knots in horses, dogs or other animals, and the spots examined with owners’ consent. No animal would be harmed.',
    shows:
      'Whether mammals share knots, as most of the seven ideas would expect, and a route to tissue beneath a knot felt in life.',
    needs: [
      'Veterinarians or animal bodyworkers',
      'A pencil Doppler or ultrasound',
      'Ethics review',
    ],
  },
  {
    n: 10,
    title: 'Acupoints on perforators',
    idea: 'Perforators might be mapped by thermal camera and Doppler while practitioners, unseen, mark the classical points by the WHO’s proportional rules. Or the channels could be laid over CT angiograms taken before abdominal flap surgery.',
    shows:
      'Whether the points sit on perforators more than chance. So far they sit only a little nearer than random points: not shown, not excluded.',
    needs: [
      'A thermal camera and Doppler',
      'Practitioners and a reader, blind to each other',
      'A statistician',
    ],
  },
  {
    n: 11,
    title: 'Whether vasomotion stops in deep meditation',
    idea: 'Vasocomputation predicts that vasomotion, the slow rhythm of the vessels’ tone, nearly stops in deep meditative cessations. It might be recorded in meditators who report them, in brain and in skin over a knot, as they sit as usual.',
    shows:
      'Whether the vessels follow the deepest meditative states. A rhythm unchanged through cessations would count against it.',
    needs: [
      'A meditation research laboratory',
      'Meditators who report cessations',
      'fNIRS or fMRI, and laser Doppler',
    ],
  },
];

/* The letter ---------------------------------------------------------------- */

/**
 * What to write in a letter of intent: each part is one thing to do. The
 * call asks for the same four; it lists the reading of the ideas first, and
 * the page leads with the applicant's own study.
 */
export const LETTER_PARTS = [
  {
    title: 'Describe your study',
    text: 'What you would measure, in whom, and what it might show.',
  },
  {
    title: 'Introduce your team',
    text: 'Who would do it, and the instruments, participants or data you already have.',
  },
  {
    title: 'Give a rough timeline and cost',
    text: 'A ballpark is enough.',
  },
  {
    title: 'Tell us where you would start',
    text: 'Which of the eleven ideas are the easiest wins, and which should come first.',
  },
] as const;

/**
 * From posting a letter to a funded study, in order, for the timeline under
 * "How to apply". The steps are the call's; "first come, first served" and
 * "as early as a few days" are ResearchHub's (team feedback, 2026-11-30).
 */
export const TIMELINE = [
  {
    title: 'You post your letter',
    text: 'One page, public on ResearchHub.',
  },
  {
    title: 'It is read and weighed',
    text: 'First come, first served, on usefulness, cost, capability and openness.',
  },
  {
    title: 'Questions, then a decision',
    text: 'Promising letters get questions. A decision can come as early as a few days after you submit.',
  },
  {
    title: 'A study is funded',
    text: 'A small one may be funded on its letter and a conversation. Where a full proposal is needed, the time to write it is paid.',
  },
] as const;

/* Applying ------------------------------------------------------------------ */

/**
 * What a letter of intent should cover. Write a letter hands it to the
 * workspace, which shows it beside the chat and opens the composer with
 * `starter`. Keep it in step with the RFP post's own text, which is what the
 * assistant reads.
 */
export const PROPOSAL_GUIDE: RfpGuide = {
  summary:
    'A one-page brief with enough detail to get the funder excited. One study, or part of one, is enough.',
  include: LETTER_PARTS.map((p) => ({ title: p.title, text: p.text })),
  length: '1 page or less',
  documentName: 'letter of intent',
  starter: [
    'I’m writing a letter of intent for the Knots of Existence call.',
    'My study: [what you would measure, in whom, and what it might show]',
    'My team: [who would do it, and the instruments, participants or data you already have]',
    'Timeline and cost: [a rough timeline and total]',
    'Where I would start: [which of the eleven ideas are the easiest wins, and which should come first]',
  ].join('\n\n'),
  pageHref: '/knots',
};

/**
 * The words on the page's main button. Where a FAQ answer uses them, the
 * page makes them do what the button does.
 */
export const WRITE_LETTER_LABEL = 'Write a letter of intent';

/** The anchor of the page's "How to apply" section. */
export const HOW_TO_APPLY_ID = 'how-to-apply';

export interface Faq {
  q: string;
  a: string;
}

export const FAQ: Faq[] = [
  {
    q: 'How do I apply?',
    a: 'Click Write a letter of intent and draft a one-page brief with the AI assistant. Letters are posted publicly on ResearchHub under this call.',
  },
  {
    q: 'Who can apply?',
    a: 'Researchers and clinicians at accredited universities, colleges and academically affiliated research hospitals. Student-led projects are welcome under qualified supervision.',
  },
  {
    q: 'Is there a deadline?',
    a: 'No. Letters are read as they arrive, first come, first served, and a decision can come as early as a few days after you submit.',
  },
  {
    q: 'How large are awards, and is overhead allowed?',
    a: 'No cost ceiling is set. Each award is a charitable gift to your institution, so it carries the institution’s gift fee and not an indirect cost rate. Major equipment purchases are unlikely to fit.',
  },
  {
    q: 'How are letters weighed?',
    a: 'On usefulness now, cost-effectiveness, and experience and capability. Working in the open counts too: a public plan, then the result, data and code.',
  },
  {
    q: 'Can I propose my own study?',
    a: 'Yes. The eleven ideas come from a non-expert working with AI and were assessed only quickly. Your own study is welcome, and so is one that counts against the perforator hypothesis.',
  },
  {
    q: 'Which knots does the call mean?',
    a: 'Small bumps that seldom hurt unless pressed hard and let go within seconds, with a release the person feels. A study should say how it would know its knots are of this kind.',
  },
  {
    q: 'What care should a study take?',
    a: 'Ethics review, comfortable pressure and a plan for referral come before any work with people. No one is asked to press, breathe or work harder or longer than they usually do.',
  },
];

/* References ---------------------------------------------------------------- */

export interface Reference {
  label: string;
  /** Left out for the project's own paper, which the page names but does not link to. */
  url?: string;
}

export const REFERENCES: Reference[] = [
  {
    label:
      'Knots of Existence, “The perforator hypothesis: knots as small arteries held shut where they pierce the fascia”. Position paper, CC BY 4.0, not peer reviewed',
  },
  {
    label:
      'Johnson, “Principles of Vasocomputation: A Unification of Buddhist Phenomenology, Active Inference, and Physical Reflex (Part I)”, opentheory.net, 2023',
    url: 'https://opentheory.net/2023/07/principles-of-vasocomputation-a-unification-of-buddhist-phenomenology-active-inference-and-physical-reflex-part-i/',
  },
];
