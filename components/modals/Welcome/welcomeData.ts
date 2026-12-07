/**
 * The one real example the welcome card replays: the epothilone B / anesthesia request for
 * proposals (post 32943) and the two proposals it received. A snapshot of production taken
 * 2026-12-07, kept here so the card makes no API requests. Scores and counts are the human
 * peer reviews only; the AI review on the zebrafish plan is left out. Funding is each
 * contributor's total in USD as prod reports it (RSC at its rate on the day it was given).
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
  /** Short form of the applying organisation, for the byline. */
  org: string;
  date: string;
  cover: string;
  /** Where the cover's subject sits in its thumbnail (CSS object-position). */
  coverPosition: string;
  reviewers: StoryPerson[];
  /** Mean of the reviewers' overall scores, out of 5. */
  score: number;
  /** Who funded it: organisations that fund calls, and people who chipped in. */
  funders: StoryFunder[];
}

export interface StoryFunder extends StoryPerson {
  usd: number;
  kind: 'funder' | 'person';
}

const ATHANATOS = {
  name: 'Athanatos Foundation',
  image: `${STORAGE}/author_profile_images/2026/04/27/blob_Mi9heek`,
};

export const STORY_RFP = {
  question: 'Does epothilone B reproducibly change responses to isoflurane?',
  title: 'Epothilone B and anesthetic sensitivity',
  org: ATHANATOS.name,
  description:
    'A small, fast funding call for independent, preregistered replications of the epothilone B anesthesia effect, in rodents and in Tetrahymena.',
  cover: `${STORAGE}/posts/users/28851/482492e5-181b-4e22-b982-f564518ff353/og.jpg`,
};

export const STORY_PROPOSALS: StoryProposal[] = [
  {
    title: 'Quantitative Testing of Epothilone B Modulation of Isoflurane Sensitivity in Zebrafish',
    author: { name: 'Railey White', image: null },
    org: 'Penn',
    date: 'Sep 29',
    cover: `${STORAGE}/posts/users/208900/1348e859-e482-4c7b-b0d4-e639ffa6fd69/reshub-cover-image.png`,
    coverPosition: '30% 70%',
    reviewers: [
      { name: 'Minghao Li', image: `${STORAGE}/author_profile_images/2025/02/10/blob_E1IqHbP` },
      {
        name: 'Alex Odoom',
        image:
          'https://lh3.googleusercontent.com/a/ACg8ocJv2Q2o-ufV5yrXTkSAQj_KzQBrW9wHDKnE89PMDFn7G2C4z3k4=s96-c',
      },
      { name: 'Prince Adekoya', image: `${STORAGE}/author_profile_images/2026/10/12/blob_n53zIut` },
      { name: 'Arvind Tailor', image: `${STORAGE}/author_profile_images/2026/09/30/blob_vnscFa1` },
      { name: 'Leonid Shaposhnikov', image: `${STORAGE}/author_profile_images/2025/08/22/blob` },
      { name: 'Muhammad Haris', image: `${STORAGE}/author_profile_images/2026/05/07/blob_xpgNT6j` },
      {
        name: 'Ya-Ping Shiau',
        image:
          'https://lh3.googleusercontent.com/a/ACg8ocLt7JlqEBLoQjxklU9pzpHUfnIZ25iY5njyYqX59_x6cPdFy9sG=s96-c',
      },
    ],
    score: 27 / 7,
    funders: [
      { ...ATHANATOS, usd: 2707, kind: 'funder' },
      {
        name: 'Tyler Diorio',
        image: `${STORAGE}/author_profile_images/2022/08/09/blob_im4Dh4d`,
        usd: 250,
        kind: 'person',
      },
      {
        name: 'Ruslan Rust',
        image: `${STORAGE}/author_profile_images/2024/10/17/blob_UbuEj4i`,
        usd: 50,
        kind: 'person',
      },
    ],
  },
  {
    title: 'Drugging the “Hard Problem” with General Anesthetics',
    author: { name: 'Jarret Weinrich', image: null },
    org: 'UCSF',
    date: 'Nov 6',
    cover: `${STORAGE}/posts/users/210052/9e385acb-fe0b-43db-b52c-838f2054a0d0/cover.jpg`,
    coverPosition: '100% 50%',
    reviewers: [
      {
        name: 'Bodhisattwa Bhat',
        image: `${STORAGE}/author_profile_images/2026/07/24/blob_d6Qrhsv`,
      },
      { name: 'Ravindra Rathore', image: null },
      { name: 'Zahra Begum', image: null },
      { name: 'José Mateus', image: `${STORAGE}/author_profile_images/2025/11/09/blob_FKTX28g` },
      {
        name: 'Alex Odoom',
        image:
          'https://lh3.googleusercontent.com/a/ACg8ocJv2Q2o-ufV5yrXTkSAQj_KzQBrW9wHDKnE89PMDFn7G2C4z3k4=s96-c',
      },
      { name: 'Ilhan Altinok', image: `${STORAGE}/author_profile_images/2025/01/26/blob_PDSU5QW` },
      { name: 'Leonid Shaposhnikov', image: `${STORAGE}/author_profile_images/2025/08/22/blob` },
      {
        name: 'Carlos Eduardo Theodoro Silva',
        image: `${STORAGE}/author_profile_images/2026/09/05/blob_zVv5nQX`,
      },
      { name: 'Jameel Khan', image: `${STORAGE}/author_profile_images/2026/04/15/blob_2Tp0IZd` },
    ],
    score: 26 / 9,
    funders: [
      { ...ATHANATOS, usd: 47639, kind: 'funder' },
      {
        name: 'ResearchHub Foundation',
        image: `${STORAGE}/author_profile_images/2025/05/28/blob_aBYdPow`,
        usd: 2000,
        kind: 'funder',
      },
      {
        name: 'Jeffrey Koury',
        image: `${STORAGE}/author_profile_images/2024/04/01/blob_Ut50nMY`,
        usd: 100,
        kind: 'person',
      },
      {
        name: 'Arshia Malek',
        image: `${STORAGE}/author_profile_images/2024/12/11/blob`,
        usd: 25,
        kind: 'person',
      },
    ],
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
    title: 'Knots of Existence: what does a foam roller release?',
    org: 'Athanatos Foundation',
    cover: `${STORAGE}/posts/users/28851/cbeca8ae-c6d3-4cf9-812b-76f3c58d2296/knots-rfp-cover-card.jpg`,
  },
  {
    title: 'How does consciousness arise?',
    org: 'ResearchHub Foundation',
    cover: `${STORAGE}/posts/users/28851/d2f4044f-7eb3-472a-8bec-dd0b2ebf4594/consciousness-rfp-cover-card.png`,
  },
];

/** The three steps: a name, a headline and one line of what really happened. */
export const STORY_STEPS = [
  {
    name: 'Ask',
    line: 'Ask what science should find out.',
    sub: 'Type a question. AI drafts it into a request for proposals.',
  },
  {
    name: 'Propose',
    line: 'Scientists send plans. Peers review them.',
    sub: 'Labs at Penn and UCSF sent plans, and other scientists wrote 16 reviews of them.',
  },
  {
    name: 'Fund',
    line: 'A funder and people fund it together.',
    sub: 'Athanatos Foundation gave the zebrafish plan $2,707, and 2 people added $300. Both plans are fully funded.',
  },
];
