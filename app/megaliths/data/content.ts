import type { RfpGuide } from '@/components/AIMode/rfpGuide';
import type { FundPanelCopy } from '@/components/RfpLanding/LiveRfpActions';
import { TAX_LINE } from './rfp';

/**
 * The page's own words. Everything here is the Athanatos Foundation's call,
 * "Cast or carved: what could decide how the megaliths were made?" (Draft 3,
 * 2 December 2026, not yet posted), shortened. Nothing is added to it, and
 * its hedges are kept.
 *
 * Left off the page, to raise with the requester: the link to the open,
 * AI-maintained evidence map the call points to for more study ideas (the
 * skill keeps readers on the page; it is still listed under References).
 * The call's grouping of its studies into three parts is dropped for one
 * flat list in the call's order; the eleventh, "Or one not listed", closes
 * the list. Everything else the call asks, lists or requires is here.
 *
 * Live facts (the amount, the funder, whether the call is open, the counts)
 * are not here: they come from the RFP (`rfp.ts`). The call's $100,000 is a
 * placeholder and appears nowhere on the page.
 */

/** A headline: its words, and the last word or two, which take the accent. */
export interface Headline {
  text: string;
  emphasis: string;
}

/* Names and labels ---------------------------------------------------------- */

export const CALL_NAME = 'Cast or Carved';
export const CALL_FROM = 'the Athanatos Foundation';

export const DOCUMENT_NAME = 'letter of intent';
export const DOCUMENT_PLURAL = 'letters';

export const APPLY_LABEL = 'Write a letter of intent';
export const APPLY_SHORT = 'Write a letter';
export const FUND_LABEL = 'Fund the research';
export const FUND_SHORT = 'Fund';

export const APPLY_SOON = 'Letters open soon.';

export const HOW_TO_APPLY_ID = 'how-to-apply';

/* Hero ---------------------------------------------------------------------- */

export const HERO: Headline & { lead: string } = {
  text: 'Were the megaliths carved, or',
  emphasis: 'cast?',
  lead: 'Most archaeologists hold that the great stones were quarried, carved and moved. A minority argue that some were cast in place, from crushed stone and a binder. This call funds studies that might help decide it, either way, chiefly from the humanities: history, philology, archaeology, conservation, museum and archival research.',
};

/* The row: the accounts of how the stones were made ------------------------- */

export interface Idea {
  id: string;
  figure?: string;
  name: string;
  says: string;
  line?: string;
}

/** Competing accounts, not steps: lettered, and the headline asks which holds. */
export const IDEAS_HEAD: Headline = { text: 'Which theory is', emphasis: 'true?' };

export const IDEA_LINE_LABEL: string | null = null;

export const IDEAS: Idea[] = [
  {
    id: 'carved',
    figure: 'A',
    name: 'Stone quarried, carved, moved',
    says: 'The established account. Quarries with tool marks and abandoned pieces, records of stone being shipped, and experiments by hand all support it.',
  },
  {
    id: 'cast',
    figure: 'B',
    name: 'Stone was cast in place',
    says: 'A minority view: some stone was made on site from processed minerals and a binder, with chemistry within the builders’ reach, later forgotten. It is argued for Giza, Pumapunku and Cusco.',
  },
  {
    id: 'both',
    figure: 'C',
    name: 'Both, in places',
    says: 'Carved blocks with cast or plastered surfaces, joints or repairs; or casting at one site and not at another.',
  },
  {
    id: 'rebuilt',
    figure: 'D',
    name: 'Rebuilt last century',
    says: 'Features made by twentieth-century restorers, and later taken for ancient work.',
  },
];

/* The list: the call's studies, one row and one picture each ---------------- */

export interface Item {
  n: number;
  title: string;
  text: string;
  lines: { label: string; text: string }[];
}

export const ITEMS_HEAD: Headline = { text: 'Ten studies that might help', emphasis: 'decide.' };

export const ITEMS_LEAD: string | null =
  'Ideas drafted with AI by a non-specialist, offered only as suggestions. Your judgement of what would really help counts for more.';

export const ITEMS: Item[] = [
  {
    n: 1,
    title: 'Samples of known origin',
    text: 'Key samples have uncertain origins. With written permission, acquire fragments from museums, site stores and restoration debris, or small cores, with controls from presumed quarries and a full chain of custody.',
    lines: [
      {
        label: 'Might show',
        text: 'Blind lab tests for radiocarbon from the air of its day, or luminescence reset when the stone was made.',
      },
      { label: 'Likely needs', text: 'Archaeology, museum and archival research, heritage law.' },
    ],
  },
  {
    n: 2,
    title: 'Trace each claim to its source',
    text: 'Both sides cite old reports (salt-coated chambers, a stone recipe on the Famine Stela) and features restorers may have made. Trace each to its earliest source in the original language, and list what was restored at key sites.',
    lines: [
      {
        label: 'Might show',
        text: 'Which claims survive, on either side: a source audit of the debate.',
      },
      {
        label: 'Likely needs',
        text: 'Arabic and medieval history, Egyptology, Andean ethnohistory, conservation and oral history.',
      },
    ],
  },
  {
    n: 3,
    title: 'What the first witnesses in the Andes recorded',
    text: 'Gather early chroniclers’ accounts of how stone was quarried, moved and fitted at Tiwanaku and Cusco, and early Quechua and Aymara dictionaries’ words for shaping or softening stone.',
    lines: [
      {
        label: 'Might show',
        text: 'Earliest testimony and terms in one corpus, useful either way.',
      },
      { label: 'Likely needs', text: 'Colonial Andean history, Quechua and Aymara philology.' },
    ],
  },
  {
    n: 4,
    title: 'What Merer’s logbooks record',
    text: 'Papyri found in 2013 include the logbook of Merer, whose crew shipped limestone from the Tura quarries to Giza under Khufu. What can its entries estimate: trips, loads, crews, time?',
    lines: [
      {
        label: 'Might show',
        text: 'Whether this stone went to the Great Pyramid’s casing, which some argue was cast.',
      },
      { label: 'Likely needs', text: 'Egyptology, economic history.' },
    ],
  },
  {
    n: 5,
    title: 'Do neighbouring blocks carry each other’s imprint?',
    text: 'In Cusco, neighbouring blocks’ edges match closely, which some read as casting. Where blocks have fallen or been taken apart, scan and compare both faces that met inside the joint.',
    lines: [
      {
        label: 'Might show',
        text: 'A cast block would carry a negative copy of its neighbour’s face; a carved one, its own tool marks.',
      },
      { label: 'Likely needs', text: 'Archaeology, photogrammetry, conservation.' },
    ],
  },
  {
    n: 6,
    title: 'Do casting’s signs appear on carved stone?',
    text: 'In Cusco, bulging faces, base knobs and ultraviolet glow are read as signs of casting. Apply the same measures, blind, to stone of known origin: modern masons’ blocks, outcrops, lab casts.',
    lines: [
      {
        label: 'Might show',
        text: 'A cheap field test, checked against known stone, or a line of evidence closed.',
      },
      { label: 'Likely needs', text: 'Archaeology, conservation, photogrammetry.' },
    ],
  },
  {
    n: 7,
    title: 'Bedding, layering and shells in the Giza blocks',
    text: 'Each side sees the opposite in the same blocks: jumbled shells, or layering running through them. No one has counted. Photograph block faces and their quarries’ bedrock, and have blind observers classify each.',
    lines: [
      {
        label: 'Might show',
        text: 'Bedding that matches the quarry counts against casting; jumbled shells without bedding fit it.',
      },
      { label: 'Likely needs', text: 'Archaeology, with a sedimentologist.' },
    ],
  },
  {
    n: 8,
    title: 'Is the volcanic stone’s magnetism intact?',
    text: 'Cooling lava records the Earth’s magnetic field; crushing scrambles it. A hand-held magnetometer tells a strong, uniform record from a weak one, without touching the stone.',
    lines: [
      {
        label: 'Might show',
        text: 'Whether andesite blocks are natural or crushed, and whether a wall’s blocks agree. Untried in the Andes, as far as is known.',
      },
      { label: 'Likely needs', text: 'Archaeological geophysics.' },
    ],
  },
  {
    n: 9,
    title: 'Matched to a quarry by chemistry, or by structure?',
    text: 'Stone cast from crushed local rock keeps its chemistry, so a chemical match alone can’t tell quarried from cast; a structural one (bedding, crystal texture, fossils in place) can. Sort the matches both sides cite by kind.',
    lines: [
      {
        label: 'Might show',
        text: 'Which quarry matches count against casting, and which don’t.',
      },
      { label: 'Likely needs', text: 'Archaeometry, history of science.' },
    ],
  },
  {
    n: 10,
    title: 'Did the andesite leave its quarry dressed or raw?',
    text: 'Both sides trace Pumapunku’s andesite to Cerro Khapia, across Lake Titicaca. Did it leave dressed or raw? Check the port’s excavations, survey the quarry, and match the monument’s precision by hand in andesite.',
    lines: [
      {
        label: 'Might show',
        text: 'Whether stone left dressed or raw, and how close stone tools get to the flattest surfaces.',
      },
      {
        label: 'Likely needs',
        text: 'Andean and experimental archaeology, with a skilled stoneworker.',
      },
    ],
  },
];

export const ITEMS_CLOSE = {
  title: 'Or one not listed.',
  text: 'Anything that might help decide how a particular monument was made.',
};

/* How to apply -------------------------------------------------------------- */

export const APPLY_HEAD: Headline = { text: 'How to', emphasis: 'apply.' };

export const APPLY_LEAD =
  'A letter of intent of a page or less, posted in public under this call. One study, or part of one, is enough.';

export const APPLY_LENGTH = '1 page or less';

export const APPLY_PARTS = [
  {
    title: 'Describe your study',
    text: 'The question, sources, method and controls; what the result might show, and where you expect to publish it; and what would count against each account.',
  },
  {
    title: 'Name where samples come from',
    text: 'If you would acquire any: what, from where, and under which permits.',
  },
  {
    title: 'Introduce your team',
    text: 'Experience; the collections, languages or instruments, permits and access already in hand; and competing interests, such as ties to authors cited.',
  },
  {
    title: 'Give a rough timeline and cost',
    text: 'And a smaller first step, if one would still tell something, with what it would cost.',
  },
  {
    title: 'Tell us where to start',
    text: 'Which studies on the list are the lowest-hanging fruit, and which come first.',
  },
] as const;

/* What happens next --------------------------------------------------------- */

export const TIMELINE_HEAD: Headline = { text: 'What happens', emphasis: 'next.' };

export const TIMELINE = [
  {
    title: 'You post your letter',
    text: 'In public on ResearchHub, under this call, where others can read it and build on it.',
  },
  {
    title: 'Every letter is read',
    text: 'As it arrives, with questions for the promising ones.',
  },
  {
    title: 'A conversation',
    text: 'A small study may be funded on its letter and a conversation; a larger one, after a full proposal.',
  },
  {
    title: 'Work in the open',
    text: 'Funded work is hoped to register its plan, keep a public log and report whatever the result.',
  },
] as const;

/* Applying, in the workspace ------------------------------------------------ */

export const GUIDE_SUMMARY =
  'Short letters of intent, chiefly from the humanities, for studies that might help decide whether some megalithic monuments were cast in place rather than carved and moved. Results against casting are as welcome as results for it.';

export const GUIDE_FUNDING_LABEL: string | null = null;

export const PROPOSAL_GUIDE: RfpGuide = {
  summary: GUIDE_SUMMARY,
  include: APPLY_PARTS.map((p) => ({ title: p.title, text: p.text })),
  length: '1 page or less',
  documentName: DOCUMENT_NAME,
  ...(GUIDE_FUNDING_LABEL ? { fundingLabel: GUIDE_FUNDING_LABEL } : {}),
  starter: [
    `I’m writing a ${DOCUMENT_NAME} for the ${CALL_NAME} call.`,
    'My study: [the question, the sources or samples, the method and controls, what the result might show, where I expect to publish it, and what result would count against casting or against the established account]',
    'My team: [who would do it, their experience, and the collections, languages, instruments, permits or access already in hand]',
    'Timeline and cost: [a rough timeline and total, and a smaller first step if there is one, with what it would cost]',
    'Where to start: [which studies on the list are the lowest-hanging fruit]',
  ].join('\n\n'),
  pageHref: '/megaliths',
};

/* Giving -------------------------------------------------------------------- */

export const FUND_PANEL: FundPanelCopy = {
  headerTitle: FUND_LABEL,
  successTitle: 'You put {amount} toward the research',
  successText: 'Thank you for backing the studies under this call.',
  ...(TAX_LINE ? { taxLine: TAX_LINE } : {}),
};

/** Shown only on a raise (`TALK_TO_TEAM` in rfp.ts); this page is not one. */
export const TALK = {
  title: 'Talk to us',
  text: '',
  button: 'Book a call',
};

/* FAQs ---------------------------------------------------------------------- */

export interface Faq {
  q: string;
  a: string;
}

export const FAQ: Faq[] = [
  {
    q: 'How do I apply?',
    a: `Click ${APPLY_LABEL} and draft it with the AI assistant. Letters are posted in public on ResearchHub, under this call.`,
  },
  {
    q: 'Who can apply?',
    a: 'Researchers at accredited universities and colleges, or at other U.S. 501(c)(3) nonprofits (to be confirmed with ResearchHub), where a principal investigator takes institutional responsibility. Student-led projects are welcome under qualified supervision.',
  },
  { q: 'Is there a deadline?', a: 'No. Letters are read as they arrive.' },
  {
    q: 'How large are awards, and is overhead allowed?',
    a: 'No cost ceiling is set. Each award is a charitable gift to the institution, so it carries its gift fee and not an indirect cost rate; major equipment purchases are unlikely to fit.',
  },
  {
    q: 'How are letters weighed?',
    a: 'On usefulness now, the chance of a significant paper whichever way it comes out, cost-effectiveness, and whether the people, permits and access are in place. Small, decisive studies are as welcome as large ones.',
  },
  {
    q: 'What might decide it?',
    a: 'Much of the evidence so far, on both sides, rests on interpretation. A few tests give an answer whose meaning can be agreed before it is known: whether the stone holds radiocarbon or reset luminescence (study 1), whether a joint’s hidden faces mirror each other (5), whether casting’s signs appear on carved stone (6), whether blocks keep their quarry’s bedding (7), and whether volcanic blocks keep a lava’s magnetism (8). They need what the humanities are best placed to supply: samples of certain origin, permits, restoration records, controls and blinding.',
  },
  {
    q: 'You are the experts',
    a: 'The studies listed are a non-specialist’s ideas, drafted with AI. You know the sources, sites and methods: say which are the lowest-hanging fruit, which come first, and which you could take on with the collections, permits, languages, instruments or skills you have. Or propose something better.',
  },
  {
    q: 'Can a study include laboratory work?',
    a: 'It may use field instruments and supply samples to the Foundation’s partner laboratories, but should not depend on major laboratory work of its own. Replicating the proposed chemistries is funded separately.',
  },
  {
    q: 'What will this call not fund?',
    a: 'Advocacy for a conclusion decided in advance, either way; catalogues of anomalies without controls; numerology; lost-civilisation or outside-builder stories; and any material bought on the antiquities market or taken without permission.',
  },
  {
    q: 'What care must a study take?',
    a: 'Nothing at a monument is sampled, marked, cleaned or struck without the national heritage authority’s permit, and no sample is taken or exported without its holder’s and the authority’s written permission, as small as the analysis allows. Experiments use legally sourced stone, oral histories need ethics review and consent, and living communities are consulted and the builders credited.',
  },
];

/* References ---------------------------------------------------------------- */

export interface Reference {
  key?: string;
  label: string;
  url?: string;
}

/**
 * Every entry in the call's own reference list, in its alphabetical order,
 * shown as suggested reading: most are not cited on the page.
 */
export const REFERENCES: Reference[] = [
  {
    label: 'Aletheia. Cast, Not Carved: an open evidence map, maintained by AI.',
    url: 'https://ejhong.github.io/aletheia/cases/megalithic-casting',
  },
  {
    label:
      'Artioli G et al. Characterization and selection of mortar samples for radiocarbon dating in the MODIS2 intercomparison. Radiocarbon (2024).',
    url: 'https://doi.org/10.1017/RDC.2024.3',
  },
  {
    label:
      'Barsoum MW, Ganguly A, Hug G. Microstructural evidence of reconstituted limestone blocks in the Great Pyramids of Egypt. Journal of the American Ceramic Society 89:3788–3796 (2006).',
  },
  { label: 'Bertonio L. Vocabulario de la lengua aymara. Juli (1612).' },
  {
    label:
      'Campbell DH, Folk RL. Ancient Egyptian pyramids: concrete or rock? Concrete International 13(8) (1991).',
  },
  { label: 'Cieza de León P. Parte primera de la chrónica del Perú. Seville (1553).' },
  { label: 'Cobo B. Historia del Nuevo Mundo (1653).' },
  {
    label:
      'Davidovits J, Huaman L, Davidovits R. Ancient organo-mineral geopolymer in South American monuments. Ceramics International 45:7385–7389 (2019).',
    url: 'https://doi.org/10.1016/j.ceramint.2019.01.024',
  },
  {
    label:
      'Davidovits J, Morris M. The Pyramids: An Enigma Solved. New York: Hippocrene Books (1988).',
  },
  { label: 'Fóti M. The Natron Theory. Budapest (2024).' },
  { label: 'Garcilaso de la Vega, el Inca. Comentarios reales de los Incas. Lisbon (1609).' },
  {
    label: 'Geopolymer Institute. Pyramids (2): the evidences.',
    url: 'https://www.geopolymer.org/?p=123',
  },
  {
    label:
      'González Holguín D. Vocabulario de la lengua general de todo el Perú llamada lengua qquichua o del Inca. Lima (1608).',
  },
  {
    label:
      'Hawke T. Evidence of geopolymer concrete in megalithic architecture of Cusco, Perú. Self-published (2026).',
    url: 'https://www.academia.edu/167345712',
  },
  {
    label:
      'Hawke T. Photogrammetric metrology of megalithic architecture in Cusco, Perú: empirical evidence for in situ geopolymer casting. Self-published (n.d.).',
    url: 'https://independent.academia.edu/TrevorHawke',
  },
  {
    label:
      'Protzen J-P. Inca Architecture and Construction at Ollantaytambo. Oxford University Press (1993).',
  },
  {
    label:
      'Protzen J-P, Nair S. The Stones of Tiahuanaco: A Study of Architecture and Construction. Cotsen Institute of Archaeology Press (2013).',
    url: 'https://escholarship.org/uc/item/2192r04f',
  },
  {
    label:
      'Tallet P. Les papyrus de la mer Rouge I: le « journal de Merer ». Institut français d’archéologie orientale (2017).',
  },
  {
    label:
      'Túnyi I, El-hemaly IA. Paleomagnetic investigation of the great Egyptian pyramids. Europhysics News 43(6):28–31 (2012).',
    url: 'https://doi.org/10.1051/epn/2012604',
  },
  {
    label:
      'Urbanová P et al. OSL mortar dating inter-comparison study: the second round of MODIS. Radiocarbon 66:1788–1800 (2024).',
    url: 'https://doi.org/10.1017/RDC.2023.124',
  },
];
