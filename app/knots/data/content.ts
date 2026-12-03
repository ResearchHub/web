import type { RfpGuide } from '@/components/AIMode/rfpGuide';

/**
 * The page's words. Everything here is the funder's call, shortened: the RFP
 * post's text and the project's own site (https://ejhong.github.io/knots/),
 * read on 24 November 2026 and the post read again on 2 December 2026, after
 * the funder's edits. Nothing is added to it. Where the funder hedges ("as
 * far as is known", "might", "it is hoped"), the page keeps the hedge. Live
 * facts (whether the call is open, how many letters) come from the RFP
 * (`rfp.ts`).
 *
 * What a reader needs from the project's site (the seven accounts, each
 * study's detail) is on the page, and the site is linked too, at the
 * funder's request: its research page from the block under the hero, beside
 * its own figure of the perforators (`RESEARCH`), and the site from the
 * references. Runaway release has its own section (`RUNAWAY`); the rest of
 * the call is under "The call in detail" (`DETAILS`), and the call in full is
 * on the RFP's own page.
 */

/* The project's research ----------------------------------------------------- */

/**
 * The block under the hero: the project's own research page, beside the
 * project's figure of the body's perforators (`public/knots/perforators.jpg`,
 * a still of the figure on the site's home page, taken 3 December 2026).
 */
export const RESEARCH = {
  url: 'https://ejhong.github.io/knots/research/',
  siteUrl: 'https://ejhong.github.io/knots/',
  image: { src: '/knots/perforators.jpg', width: 1100, height: 1193 },
  /** The paper the paragraph names, linked as the site's About page links it. */
  paper: {
    title: 'The perforator hypothesis',
    url: 'https://ejhong.github.io/knots/research/perforator-hypothesis/',
  },
};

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
 * release, and are in that section (`RUNAWAY.studies`), not in this list.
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

/* Runaway release ------------------------------------------------------------ */

/**
 * The call's second, smaller question, in its own section: the call's
 * section on it and its two studies (12 and 13, shortened from the project's
 * research page like `STUDIES`). The care the call asks around it and its
 * help lines are left to the call in full (Kobe, 2026-12-03).
 */
export const RUNAWAY = {
  studies: [
    {
      n: 12,
      title: 'Characterise runaway release',
      idea: 'It might begin with interviews: one or two people who know runaway release at first hand might be introduced, with their agreement, and this part depends on that agreement. Once their accounts give a profile, others might be found in what is already recorded, and through teachers, clinicians and support services.',
      shows:
        'Whether others describe it too, and under what names; whether it is one recognisable pattern or several things; how common it is, who is at risk and what helps.',
      needs: [
        'A qualitative or clinical researcher, best with experience of meditation-related difficulty',
        'Ethics review',
        'Support at hand for participants',
      ],
    },
    {
      n: 13,
      title: 'Examine someone in runaway release',
      idea: 'People already in runaway release might be examined while it runs and again as it settles: ultrasound of the fascial layers and their glide, colour Doppler, skin-flow imaging and photographs. No one would be asked to begin or seek it, and their care would come first. For now it is limited to the one or two people who might be introduced.',
      shows:
        'Whether the tissue itself is changing, or only perception. The process runs its course, so a record can be made only while it runs.',
      needs: [
        'Ultrasound with colour Doppler, and skin-flow imaging',
        'A clinician who knows meditation-related difficulty',
        'One or two people, by introduction',
        'A plan for referral',
        'Ethics review',
      ],
    },
  ] satisfies Study[],
};

/* The letter ---------------------------------------------------------------- */

/**
 * What to write in a letter of intent: each part is one thing to do. The
 * call asks for the same things in four parts; it lists the reading of the
 * ideas first, and the page leads with the applicant's own study. Where the
 * applicant would publish is its own part, because the funder asked for it
 * by name (2 December 2026) and weighs it ("A significant paper"); it is
 * worded for a study that could lead to a paper, since a letter may offer
 * only a reading of the list.
 */
export const LETTER_PARTS = [
  {
    title: 'Describe your study',
    text: 'What you would measure, in whom, and what it might show.',
  },
  {
    title: 'Say where you would publish',
    text: 'If it could lead to a paper, the journal you would aim for. A clean negative result is publishable too.',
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
    text: 'Which of the study ideas are the easiest wins, and which should come first.',
  },
] as const;

/**
 * From posting a letter to a funded study, in order, for the timeline under
 * "How to apply". The steps are the call's; "first come, first served" and
 * "as early as a few days" are ResearchHub's (team feedback, 2026-11-30).
 * The last step reads the call's "Where a full proposal is needed, it will
 * be asked for" as an invitation, after the letter, for a larger study
 * (Kobe, 2026-12-03).
 */
export const TIMELINE = [
  {
    title: 'You post your letter',
    text: 'One page, public on ResearchHub.',
  },
  {
    title: 'It is read and weighed',
    text: 'First come, first served, on usefulness, cost, capability, the paper it could yield and openness.',
  },
  {
    title: 'Questions, then a decision',
    text: 'Promising letters get questions. A decision can come as early as a few days after you submit.',
  },
  {
    title: 'A study is funded',
    text: 'A small study can be funded on its letter and a conversation. For a larger one, you will be invited to submit a full proposal.',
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
    'Where I would publish: [if it could lead to a paper, the journal you would aim for]',
    'My team: [who would do it, and the instruments, participants or data you already have]',
    'Timeline and cost: [a rough timeline and total]',
    'Where I would start: [which of the study ideas are the easiest wins, and which should come first]',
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

/* The call in detail --------------------------------------------------------- */

/**
 * One of the call's own sections, closed until opened. `body` is paragraphs
 * and, as arrays, bulleted lists; `[words](url)` in either is a link.
 */
export interface Detail {
  title: string;
  body: (string | string[])[];
}

export const DETAILS_TITLE = 'The call in detail';

/**
 * The parts of the call the sections above shorten or leave out, in the
 * call's order and in its words, shortened: what counts as a knot, the
 * hypothesis and the offer to take it up, where to begin, the letter in
 * full, what happens after, who may apply and care. The funder asked
 * (2 December 2026) for these details to be on the page or the call in full
 * to be linked prominently; the page does both. Runaway release, which he
 * named, has its own section (`RUNAWAY`).
 */
export const DETAILS: Detail[] = [
  {
    title: 'The knots meant here',
    body: [
      'A knot is felt as a bump, from very small to about the size of a penny. It seldom hurts unless pressed hard, as under a foam roller, so tenderness does not define it. Its release does: a knot lets go within seconds, most familiarly under a roller or a bodyworker’s hand, though possibly due mainly to the breath, and the person feels it go, often with a tingle over the spot. A rush of feeling is often reported to follow at once: relief or well-being, at times tears or euphoria, and most of all when a whole cluster lets go together.',
      'A knot does not always stand out. An area with many knots seems less flexible, and is felt more as a dull block. A trained breath may be needed for the person to feel its knots as distinct bumps, and to release them; another’s hand might possibly feel them too. As the knots let go, the block seems to ease. So an examiner’s hand on a body at rest might find no bumps where there are many knots.',
      'A study that marks or counts knots should say how it would know they are of this kind; a bump or a tender spot is not enough. People who foam-roll regularly are a likely group to begin with: many may know this release in themselves, and they can be studied doing only what they already do. Bodyworkers, who feel knots in others, are another.',
    ],
  },
  {
    title: 'The perforator hypothesis, and taking it up',
    body: [
      'A position paper, “The perforator hypothesis: knots as small arteries held shut where they pierce the fascia”, argues from established physiology that a knot is a cutaneous perforator held shut by its own wall. It grew from vasocomputation, the proposal that held predictions are held vascular tension (Johnson 2023), and from two reports of runaway release. It is untested. The paper sets out the six other ideas at their strongest, and the measurements that would refute it.',
      'The paper was written by AI under its author’s direction and has not been peer reviewed, and its author will not take it to a journal. If, having weighed the alternatives, you think the perforator hypothesis is the best fit, take it up: test it, rework it, publish it (the paper is CC BY 4.0). A letter can propose that write-up, and it can be funded. If you think a rival theory fits better, the models, data and code are open to you too. The paper, models, data and code are on [the project’s site](https://ejhong.github.io/knots/).',
      'Studies that count against the hypothesis are as welcome as studies that support it.',
    ],
  },
  {
    title: 'Where to begin',
    body: [
      'The study ideas come from a non-expert working with AI, meant to show the kind of thing that might help. They were assessed only quickly, and some may prove not useful, or not worth doing now. You know the methods, the pitfalls and what is feasible, so three judgements would help more than any one idea:',
      [
        'The lowest-hanging fruit. Which could be done soon and cheaply, and still tell something?',
        'What to address first. The list starts with what is felt, and by whom, since much of the rest builds on it. Is that where to begin, and what should be taken up now?',
        'What you could do. Which could you take on, with the skills, instruments, laboratory, patients or data you have, alone or with others?',
      ],
      'One likely place to start, though you may judge otherwise, is with what people report. Two studies need no instruments and could start now: what people who foam-roll feel (study 1), asked of them and of bodyworkers, and a description of runaway release (study 12), from people who know it at first hand. One team might do both. Neither need be large: their use is to tell the studies that measure whom to recruit, and where and when to look.',
    ],
  },
  {
    title: 'What a letter covers, in full',
    body: [
      'A page or less, which should not take long to write:',
      [
        'Your reading of the list. Which studies are the lowest-hanging fruit, and which should be addressed first, including ones you would not take on yourself.',
        'What you would do. The question, what you would measure, in whom and with what, what the result might show, and where you would expect to publish it. If it studies knots, say how you would know they are the ones meant here.',
        'Who would do it. The people and their relevant experience, the instruments, laboratory, participants or data already to hand, and any competing interests.',
        'Time and cost. A rough timeline and a rough total cost. If a smaller first step would still tell something, say what it is and what it would cost.',
      ],
      'One study, or part of one, is enough. A reading of the list helps even without an offer to take any of it on. Letters are public: post yours on ResearchHub under this call, where others can read it and build on it.',
    ],
  },
  {
    title: 'What happens next',
    body: [
      'Every letter will be read, and promising ones followed up with questions. A small study may be funded on its letter and a conversation. Where a full proposal is needed, it will be asked for. No cost ceiling is set.',
      'It is hoped that funded work will register its plan in public before data are collected, report its result, whatever it is, in a peer-reviewed journal where it can, share its data and code, and keep a simple public log of updates. Frequent one-liners are ideal (“first three participants recorded”, “switched from thermal imaging to laser speckle”). These weigh in selection.',
    ],
  },
  {
    title: 'Who may apply, and how awards are made',
    body: [
      'Researchers and clinicians at accredited universities, colleges and academically affiliated research hospitals may apply. A principal investigator there takes institutional responsibility for the work; student-led projects are welcome under qualified supervision.',
      'Each award is made as a charitable gift to the recipient institution, so it carries the institution’s gift fee and not a sponsored-project indirect cost rate. Awards assume access to existing equipment, facilities and qualified supervision; major equipment purchases are unlikely to fit.',
    ],
  },
  {
    title: 'Care',
    body: [
      'Any study with people needs ethics review, comfortable pressure and a plan for referral, and work with animals or with human tissue needs the approvals its institution requires, all before work begins. Breathing should be ordinary or, for people who already use a breath to release their knots, that breath as they already use it. No one should be taught a breath, or asked to press, breathe or work harder or longer, or to release more knots, than they usually do. Nothing here is a practice or a protocol.',
    ],
  },
];

/* FAQ ------------------------------------------------------------------------ */

export interface Faq {
  q: string;
  a: string;
}

/**
 * Quick answers. Who may apply, which knots are meant and the care a study
 * takes are under "The call in detail", which says them in full.
 */
export const FAQ: Faq[] = [
  {
    q: 'How do I apply?',
    a: 'Click Write a letter of intent and draft a one-page brief with the AI assistant. Letters are posted publicly on ResearchHub under this call.',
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
    a: 'On usefulness now, cost-effectiveness, experience and capability, and whether the work could yield a significant paper in a peer-reviewed journal, whichever way it comes out (a clean negative result is publishable too). Working in the open counts as well: a public plan, then the result, data and code.',
  },
  {
    q: 'Can I propose my own study?',
    a: 'Yes. The study ideas come from a non-expert working with AI and were assessed only quickly. Your own study is welcome, and so is one that counts against the perforator hypothesis.',
  },
];

/* References ---------------------------------------------------------------- */

export interface Reference {
  label: string;
  url: string;
}

/**
 * The project's site stands for its own position paper (the funder asked,
 * 2 December 2026, for the site rather than the paper); the rest are the
 * works the call cites.
 */
export const REFERENCES: Reference[] = [
  {
    label: 'Knots of Existence, the project’s site',
    url: 'https://ejhong.github.io/knots/',
  },
  {
    label:
      'Johnson, “Principles of Vasocomputation: A Unification of Buddhist Phenomenology, Active Inference, and Physical Reflex (Part I)”, opentheory.net, 2023',
    url: 'https://opentheory.net/2023/07/principles-of-vasocomputation-a-unification-of-buddhist-phenomenology-active-inference-and-physical-reflex-part-i/',
  },
  {
    label:
      'Lindahl, Fisher, Cooper et al., “The varieties of contemplative experience: A mixed-methods study of meditation-related challenges in Western Buddhists”, PLoS One, 2017',
    url: 'https://doi.org/10.1371/journal.pone.0176239',
  },
  {
    label:
      'Cooper, Lindahl, Palitsky, Britton, “‘Like a Vibration Cascading through the Body’: Energy-Like Somatic Experiences Reported by Western Buddhist Meditators”, Religions, 2021',
    url: 'https://doi.org/10.3390/rel12121042',
  },
];
