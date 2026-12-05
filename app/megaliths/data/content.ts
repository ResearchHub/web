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
  lead: 'Most archaeologists hold that the great stones were quarried, carved and moved. A minority argue that some were cast in place, from crushed stone and a binder. This call funds studies that might help decide it, either way.',
};

/* The row: the accounts of how the stones were made ------------------------- */

export interface Idea {
  id: string;
  figure?: string;
  name: string;
  says: string;
  line?: string;
}

export const IDEAS_HEAD: Headline = { text: 'Four accounts of the same', emphasis: 'stones.' };

export const IDEA_LINE_LABEL: string | null = null;

export const IDEAS: Idea[] = [
  {
    id: 'carved',
    name: 'Quarried, carved, moved',
    says: 'The established account. Quarries with tool marks and abandoned pieces, records of stone being shipped, and experiments by hand all support it.',
  },
  {
    id: 'cast',
    name: 'Cast in place',
    says: 'A minority view: some stone was made on site from processed minerals and a binder, with chemistry within the builders’ reach, later forgotten. It is argued for Giza, Pumapunku and Cusco.',
  },
  {
    id: 'both',
    name: 'Both, in places',
    says: 'Carved blocks with cast or plastered surfaces, joints or repairs; or casting at one site and not at another.',
  },
  {
    id: 'rebuilt',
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
    title: 'Samples beyond doubt',
    text: 'Several samples the debate rests on have uncertain origins. With written permission, find and acquire fragments already held by museums and site stores, restoration debris and, where allowed, small cores, with matched controls from the presumed quarries, each with a full chain of custody.',
    lines: [
      {
        label: 'Might show',
        text: 'In blind laboratory tests, whether the stone holds radiocarbon from the air of its day, or grains whose luminescence was reset when it was made.',
      },
      { label: 'Likely needs', text: 'Archaeology, museum and archival research, heritage law.' },
    ],
  },
  {
    n: 2,
    title: 'Written or rebuilt: where the evidence comes from',
    text: 'Both sides cite a few old reports (chambers coated in salt, a recipe for stone on the Famine Stela, buildings that appeared in a night) and features restorers may have made. Trace each report to its earliest source, in the original language, and compile what was restored at a few key sites.',
    lines: [
      {
        label: 'Might show',
        text: 'Which claims and features survive the tracing, whichever side cited them: a source audit of the whole debate.',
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
    text: 'Gather what the early chroniclers wrote about how stone was quarried, moved, dressed and fitted at Tiwanaku and Cusco, read with the stoneworking words of the first Quechua and Aymara dictionaries, including any for softening or moulding stone.',
    lines: [
      {
        label: 'Might show',
        text: 'A corpus of the earliest testimony and terms, useful whatever it shows about casting.',
      },
      { label: 'Likely needs', text: 'Colonial Andean history, Quechua and Aymara philology.' },
    ],
  },
  {
    n: 4,
    title: 'What Merer’s logbooks record',
    text: 'Papyri found in 2013 on the Red Sea include the logbook of Merer, whose crew shipped limestone from the Tura quarries to Giza in Khufu’s reign. What do its entries allow to be estimated: trips, loads, crews, time?',
    lines: [
      {
        label: 'Might show',
        text: 'Whether the logbooks bear out the reading that this stone went to the Great Pyramid’s casing, whose blocks some argue were cast.',
      },
      { label: 'Likely needs', text: 'Egyptology, economic history.' },
    ],
  },
  {
    n: 5,
    title: 'The two faces of a joint',
    text: 'In Cusco the visible edges of neighbouring blocks follow each other closely, which some read as casting. Where blocks have fallen, shifted or been taken apart, scan at high resolution both faces that meet inside the joint, and compare them.',
    lines: [
      {
        label: 'Might show',
        text: 'A block cast against its neighbour would carry a negative copy of its face, down to the fine marks; a carved one, its own tool marks.',
      },
      { label: 'Likely needs', text: 'Archaeology, photogrammetry, conservation.' },
    ],
  },
  {
    n: 6,
    title: 'Do casting’s signs appear on carved stone?',
    text: 'Bulging faces, knobs at the base of blocks and ultraviolet glow on them are read in Cusco as signs of soft material in forms. Apply the same measures, blind, to stone of known origin: blocks cut by modern masons, natural outcrops, experimental surfaces, laboratory casts.',
    lines: [
      {
        label: 'Might show',
        text: 'Either a cheap field test, checked against known-carved and known-cast stone, or a line of evidence closed.',
      },
      { label: 'Likely needs', text: 'Archaeology, conservation, photogrammetry.' },
    ],
  },
  {
    n: 7,
    title: 'Bedding, layering and shells in the Giza blocks',
    text: 'The two sides report opposite things about the same blocks: shells lying jumbled, or layering that runs through them. No one has counted. Photograph block faces and the bedrock of their quarries, and have observers who do not know which is which classify each.',
    lines: [
      {
        label: 'Might show',
        text: 'Blocks that match their quarry’s bedding count against casting; jumbled shells without bedding are what casting predicts.',
      },
      { label: 'Likely needs', text: 'Archaeology, with a sedimentologist.' },
    ],
  },
  {
    n: 8,
    title: 'The magnetism of the volcanic blocks',
    text: 'Lava records the Earth’s magnetic field as it cools, and crushing scrambles that record. A hand-held magnetometer mapped over a block can tell a strong, uniform magnetisation from a weak one without touching the stone.',
    lines: [
      {
        label: 'Might show',
        text: 'Whether andesite blocks are natural or crushed, and in standing walls whether they point every way or agree. As far as is known, untried in the Andes.',
      },
      { label: 'Likely needs', text: 'Archaeological geophysics.' },
    ],
  },
  {
    n: 9,
    title: 'What the quarry matches can and cannot show',
    text: 'Stone cast from crushed local rock would share that rock’s chemical fingerprint, so a chemical match alone cannot tell quarried from cast. A match that rests on structure (bedding, crystal texture, fossils in place) can. Review the attributions both sides cite, and record which kind each is.',
    lines: [
      {
        label: 'Might show',
        text: 'Which quarry matches count against casting at a site, and which count neither way.',
      },
      { label: 'Likely needs', text: 'Archaeometry, history of science.' },
    ],
  },
  {
    n: 10,
    title: 'The andesite’s road, and a finish by hand',
    text: 'Both sides trace Pumapunku’s andesite to Cerro Khapia, across Lake Titicaca; what separates them is whether dressed blocks or raw material left the mountain. Check the excavation records of the lakeshore port, survey the quarry, and repeat the monument’s precision by hand, on real andesite.',
    lines: [
      {
        label: 'Might show',
        text: 'Whether stone left the mountain dressed or raw, and how close stone tools come to the monument’s flattest surfaces.',
      },
      {
        label: 'Likely needs',
        text: 'Andean archaeology, experimental archaeology with a skilled stoneworker.',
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
    text: 'The question, sources, method and controls, and what would count against each account.',
  },
  {
    title: 'Name where samples come from',
    text: 'If you would acquire any: what, from where, and under which permits.',
  },
  {
    title: 'Introduce your team',
    text: 'Experience, permits and access in hand, and competing interests, such as ties to authors cited.',
  },
  {
    title: 'Give a rough timeline and cost',
    text: 'And a smaller first step, if one would still tell something.',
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
    text: 'A small study may be funded on its letter and a talk; a larger one, after a full proposal.',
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
    'My study: [the question, the sources or samples, the method and controls, and what result would count against casting or against the established account]',
    'My team: [who would do it, and the permits, collections or access already in hand]',
    'Timeline and cost: [a rough timeline and total, and a smaller first step if there is one]',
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

export const REFERENCES: Reference[] = [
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
      'Barsoum MW, Ganguly A, Hug G. Microstructural evidence of reconstituted limestone blocks in the Great Pyramids of Egypt. Journal of the American Ceramic Society 89:3788–3796 (2006).',
  },
  {
    label:
      'Davidovits J, Huaman L, Davidovits R. Ancient organo-mineral geopolymer in South American monuments. Ceramics International 45:7385–7389 (2019).',
    url: 'https://doi.org/10.1016/j.ceramint.2019.01.024',
  },
  {
    label:
      'Campbell DH, Folk RL. Ancient Egyptian pyramids: concrete or rock? Concrete International 13(8) (1991).',
  },
  {
    label:
      'Tallet P. Les papyrus de la mer Rouge I: le « journal de Merer ». Institut français d’archéologie orientale (2017).',
  },
  {
    label:
      'Hawke T. Evidence of geopolymer concrete in megalithic architecture of Cusco, Perú. Self-published (2026).',
    url: 'https://www.academia.edu/167345712',
  },
  {
    label:
      'Túnyi I, El-hemaly IA. Paleomagnetic investigation of the great Egyptian pyramids. Europhysics News 43(6):28–31 (2012).',
    url: 'https://doi.org/10.1051/epn/2012604',
  },
  {
    label:
      'Artioli G et al. Characterization and selection of mortar samples for radiocarbon dating in the MODIS2 intercomparison. Radiocarbon (2024).',
    url: 'https://doi.org/10.1017/RDC.2024.3',
  },
  {
    label:
      'Urbanová P et al. OSL mortar dating inter-comparison study: the second round of MODIS. Radiocarbon 66:1788–1800 (2024).',
    url: 'https://doi.org/10.1017/RDC.2023.124',
  },
  {
    label: 'Aletheia. Cast, Not Carved: an open evidence map, maintained by AI.',
    url: 'https://ejhong.github.io/aletheia/cases/megalithic-casting',
  },
];
