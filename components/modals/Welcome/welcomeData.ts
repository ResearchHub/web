/**
 * The example the welcome card replays. The question and cover are a real request for
 * proposals (post 32943), and the proposal thumbnails are the covers of its two real
 * proposals; the funder, the proposals' titles and authors, their scores and the funding
 * are made up to show the process at its clearest: a funder puts in 75% and the community
 * adds 25%. Faces are real ResearchHub avatars, shown without names. Nothing is fetched, so the
 * card makes no API requests.
 */

const STORAGE = 'https://storage.prod.researchhub.com/uploads';

export interface StoryPerson {
  name: string;
  /** Profile photo, or null for the generated pixel avatar the site shows instead. */
  image: string | null;
}

export interface StoryProposal {
  title: string;
  author: StoryPerson;
  date: string;
  cover: string;
  /** Where the cover's subject sits in its thumbnail (CSS object-position). */
  coverPosition: string;
  /** A few reviewers' faces; `reviewCount` is how many reviewed it in all. */
  reviewers: StoryPerson[];
  reviewCount: number;
  /** Mean of the reviewers' overall scores, out of 5. */
  score: number;
  funding: {
    /** What the call's funder put in, in USD. */
    funder: number;
    /** What the community added on top, in USD, from `people` people. */
    community: number;
    people: number;
    faces: StoryPerson[];
  };
}

/** A made-up funder, drawn with its own logo (see `FunderLogo`). */
export const STORY_FUNDER = 'Daybreak Science Foundation';

const face = (path: string): StoryPerson => ({ name: path, image: `${STORAGE}/${path}` });
const FACES = {
  a: face('author_profile_images/2022/08/09/blob_im4Dh4d'),
  b: face('author_profile_images/2024/10/17/blob_UbuEj4i'),
  c: face('author_profile_images/2024/04/01/blob_Ut50nMY'),
  d: face('author_profile_images/2024/12/11/blob'),
  e: face('author_profile_images/2025/02/10/blob_E1IqHbP'),
  f: face('author_profile_images/2026/10/12/blob_n53zIut'),
  g: face('author_profile_images/2025/08/22/blob'),
  h: face('author_profile_images/2026/07/24/blob_d6Qrhsv'),
  i: face('author_profile_images/2025/11/09/blob_FKTX28g'),
  j: face('author_profile_images/2026/04/15/blob_2Tp0IZd'),
};

export const STORY_RFP = {
  question: 'Does epothilone B reproducibly change responses to isoflurane?',
  title: 'Epothilone B and anesthetic sensitivity',
  description:
    'A small, fast funding call for independent, preregistered replications of the epothilone B anesthesia effect, in rodents and in Tetrahymena.',
  cover: `${STORAGE}/posts/users/28851/482492e5-181b-4e22-b982-f564518ff353/og.jpg`,
};

export const STORY_PROPOSALS: StoryProposal[] = [
  {
    title: 'A preregistered replication of the epothilone B effect in rats',
    author: { name: 'Maya Okafor', image: null },
    date: 'Sep 29',
    cover: `${STORAGE}/posts/users/208900/1348e859-e482-4c7b-b0d4-e639ffa6fd69/reshub-cover-image.png`,
    coverPosition: '30% 70%',
    reviewers: [FACES.e, FACES.f, FACES.g],
    reviewCount: 7,
    score: 4.4,
    funding: {
      funder: 15000,
      community: 5000,
      people: 18,
      faces: [FACES.a, FACES.b, FACES.c, FACES.d],
    },
  },
  {
    title: 'Imaging microtubules in Tetrahymena under isoflurane',
    author: { name: 'Daniel Reyes', image: null },
    date: 'Nov 6',
    cover: `${STORAGE}/posts/users/210052/9e385acb-fe0b-43db-b52c-838f2054a0d0/cover.jpg`,
    coverPosition: '100% 50%',
    reviewers: [FACES.h, FACES.i, FACES.j],
    reviewCount: 9,
    score: 4.1,
    funding: {
      funder: 30000,
      community: 10000,
      people: 31,
      faces: [FACES.d, FACES.c, FACES.e, FACES.a],
    },
  },
];

/** Other open calls, shown greyed out under the story's card as the rest of the feed. */
export const STORY_NEIGHBOURS = [
  {
    title: 'BPC-157: What are the benefits and risks?',
    org: 'ResearchHub Foundation',
    cover: `${STORAGE}/posts/users/28851/e80392fb-fd26-44f1-b799-23df987ed9fa/bpc157-cover-card.jpg`,
  },
  {
    title: 'Audit Biomedical Research with AI',
    org: 'ResearchHub',
    cover: `${STORAGE}/posts/users/28851/f3f8c8e5-333f-45fa-b876-a0b328a2a122/audit-rfp-cover-card.png`,
  },
  {
    title: 'How does consciousness arise?',
    org: 'ResearchHub Foundation',
    cover: `${STORAGE}/posts/users/28851/d2f4044f-7eb3-472a-8bec-dd0b2ebf4594/consciousness-rfp-cover-card.png`,
  },
];

/** The three steps: a name, a headline and one line of detail. */
export const STORY_STEPS = [
  {
    name: 'Ask',
    line: 'Ask what science should find out.',
    sub: 'Type a question. AI drafts it into a request for proposals.',
  },
  {
    name: 'Propose',
    line: 'Scientists send plans. Peers review them.',
    sub: 'Labs send proposals, and other scientists review each one in the open.',
  },
  {
    name: 'Fund',
    line: 'A funder gives. The community adds.',
    sub: 'Funders back the plans they believe in, and anyone can chip in alongside them.',
  },
];
