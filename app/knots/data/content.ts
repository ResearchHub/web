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

/** What a letter of intent covers, in order. */
export const LETTER_PARTS = [
  {
    title: 'Your reading of the list',
    text: 'Which studies are the easiest wins, and which should come first.',
  },
  {
    title: 'What you would do',
    text: 'What you would measure, in whom, and what it might show.',
  },
  {
    title: 'Who would do it',
    text: 'The people, and the instruments, participants or data to hand.',
  },
  {
    title: 'Time and cost',
    text: 'A rough timeline and total cost.',
  },
] as const;

/** How letters are weighed. */
export const WEIGHED = [
  {
    title: 'Usefulness now',
    text: 'What the study would settle, and how much of the rest depends on it.',
  },
  {
    title: 'Cost-effectiveness',
    text: 'What it would settle for what it would cost. A low price alone is not enough.',
  },
  {
    title: 'Experience and capability',
    text: 'Whether the people, instruments and access to participants are in place.',
  },
] as const;

/** What happens after a letter is posted. */
export const NEXT_STEPS = [
  { title: 'Every letter is read', text: 'As it arrives. Letters are public on ResearchHub.' },
  { title: 'Questions follow', text: 'Promising letters are followed up.' },
  {
    title: 'Small studies can start',
    text: 'One may be funded on its letter and a conversation.',
  },
  {
    title: 'Full proposals are paid',
    text: 'Where one is needed, the time to write it is paid, funded or not.',
  },
] as const;

/**
 * The public log the funder hopes funded work will keep. The second and
 * third lines are the funder's own examples; the first and last restate what
 * the call hopes for (a plan registered before data are collected, and the
 * result reported with its data and code).
 */
export const LOG_LINES = [
  'plan registered, before data are collected',
  'first three participants recorded',
  'switched from thermal imaging to laser speckle',
  'result reported, with data and code',
] as const;

/* Applying ------------------------------------------------------------------ */

/**
 * What a letter of intent should cover. Write a letter hands it to the
 * workspace, which shows it beside the chat and opens the composer with
 * `starter`. Keep it in step with the RFP post's own text, which is what the
 * assistant reads.
 */
export const PROPOSAL_GUIDE: RfpGuide = {
  summary: 'A letter of intent, one page or less. One study, or part of one, is enough.',
  include: LETTER_PARTS.map((p) => ({ title: p.title, text: p.text })),
  length: '1 page or less',
  documentName: 'letter of intent',
  starter: [
    'I’m writing a letter of intent for the Knots of Existence call.',
    'My reading of the list: [which studies are the easiest wins, and which should come first]',
    'What I would do: [what you would measure, in whom, and what it might show]',
    'Who, when and cost: [the people, what is to hand, a rough timeline and total]',
  ].join('\n\n'),
  pageHref: '/knots',
};

/** The anchor of the page's "How to apply" section. */
export const HOW_TO_APPLY_ID = 'how-to-apply';

export interface Faq {
  q: string;
  a: string;
}

export const FAQ: Faq[] = [
  {
    q: 'How do I apply?',
    a: 'Click Write a letter of intent and draft it with the AI assistant. One page or less: your reading of the list, what you would do, who would do it, and a rough timeline and cost. Letters are posted on ResearchHub under this call.',
  },
  {
    q: 'Which knots does the call mean?',
    a: 'Bumps, from very small to about the size of a penny, that seldom hurt unless pressed hard and that let go within seconds under a roller or a hand, with a release the person feels, often with a rush of relief. A study that marks or counts knots should say how it would know they are of this kind; a bump or a tender spot is not enough.',
  },
  {
    q: 'Who may apply?',
    a: 'Researchers and clinicians at accredited universities, colleges and academically affiliated research hospitals. A principal investigator there takes institutional responsibility for the work. Student-led projects are welcome under qualified supervision.',
  },
  {
    q: 'How are awards made?',
    a: 'Each award is a charitable gift to the recipient institution, so it carries the institution’s gift fee and not a sponsored-project indirect cost rate. Awards assume access to existing equipment, facilities and qualified supervision; major equipment purchases are unlikely to fit.',
  },
  {
    q: 'Is there a deadline or a budget limit?',
    a: 'No. Letters are read as they arrive, and no cost ceiling is set. If a smaller first step would still tell something, say what it is and what it would cost.',
  },
  {
    q: 'Are letters public?',
    a: 'Yes. Letters are posted on ResearchHub under this call, where others can read them and build on them.',
  },
  {
    q: 'Can I propose a study that is not on the list?',
    a: 'Yes. The eleven ideas come from a non-expert working with AI and were assessed only quickly, so some may not be worth doing. The study you think would actually decide the question matters more than any listed.',
  },
  {
    q: 'Can a study count against the perforator hypothesis?',
    a: 'Yes. Studies that count against the hypothesis are as welcome as studies that support it. A useful result may be positive, negative or inconclusive.',
  },
  {
    q: 'Has the position paper been peer reviewed?',
    a: 'No. It was written by AI under its author’s direction, has not been peer reviewed, and its author will not take it to a journal. It is CC BY 4.0: if you think the hypothesis is the best fit, take it up, test it, rework it and publish it. A letter can propose that write-up, and it can be funded.',
  },
  {
    q: 'What care should a study take?',
    a: 'Any study with people needs ethics review, comfortable pressure and a plan for referral before work begins, and work with animals or human tissue needs the approvals its institution requires. No one should be taught a breath, or asked to press, breathe or work harder or longer than they usually do. Nothing here is a practice or a protocol.',
  },
  {
    q: 'What is hoped for from funded work?',
    a: 'That it registers its plan in public before data are collected, reports whatever the result, shares its data and code, and keeps a simple public log of updates. These weigh in selection.',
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
