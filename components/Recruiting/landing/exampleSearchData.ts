/**
 * PLACEHOLDER: the landing page's example search.
 *
 * Every person, institution and paper below is FICTIONAL, made up for the
 * page's layout. The product owner will replace this with a real example
 * search before launch. Until then, do not swap in real people's names.
 */

import type { RecruitingPerson } from '@/types/recruiting';

/** The brief, as the recruiter typed it into the chat. */
export const EXAMPLE_BRIEF =
  'Senior scientist for a cell therapy team. Must have run pooled CRISPR screens in primary human T cells, ideally in vivo, and led the work as first or last author in the last five years. Prefer people in the US, but keep strong fits elsewhere.';

const person = (
  rank: number,
  fields: Omit<
    RecruitingPerson,
    | 'rank'
    | 'openalexId'
    | 'orcidUrl'
    | 'openalexUrl'
    | 'hIndex'
    | 'worksCount'
    | 'citedByCount'
    | 'email'
    | 'emailSourceUrl'
    | 'emailStatus'
    | 'reasonPending'
    | 'sector'
    | 'firstPaperYear'
    | 'experienceYears'
  >
): RecruitingPerson => ({
  rank,
  openalexId: `example-${rank}`,
  // No links: these people do not exist.
  orcidUrl: '',
  openalexUrl: '',
  hIndex: null,
  worksCount: null,
  citedByCount: null,
  // No email in the example: lookup is a pass feature, not shown here.
  email: '',
  emailSourceUrl: '',
  emailStatus: 'none',
  reasonPending: false,
  // Not made up here: a card leaves out what it does not have.
  sector: null,
  firstPaperYear: null,
  experienceYears: null,
  ...fields,
});

export const EXAMPLE_PEOPLE: RecruitingPerson[] = [
  person(1, {
    name: 'Ilse Varnholt',
    institution: 'Altmoor Institute of Technology',
    country: 'US',
    reason:
      'First author of two papers on pooled CRISPR screens in primary human T cells (2023, 2025), the latest in vivo in a solid tumor model.',
    orcid: 'example',
    keyPapers: [
      {
        title: 'In vivo pooled CRISPR screening in primary human T cells',
        year: 2025,
        venue: '',
        url: '',
      },
      {
        title: 'A genome-wide knockout screen for T cell persistence',
        year: 2023,
        venue: '',
        url: '',
      },
    ],
    matchedPapersCount: 6,
  }),
  person(2, {
    name: 'Tomas Okafor-Lind',
    institution: 'University of Westmere',
    country: 'US',
    reason:
      'Last author on CRISPR activation and interference screens for T cell exhaustion, from 2022 to 2025.',
    orcid: 'example',
    keyPapers: [
      {
        title: 'Paired CRISPRa and CRISPRi screens in exhausted T cells',
        year: 2025,
        venue: '',
        url: '',
      },
      {
        title: 'Transcription factor screens for CAR T cell fitness',
        year: 2024,
        venue: '',
        url: '',
      },
      { title: 'Base editing screens in primary human T cells', year: 2022, venue: '', url: '' },
    ],
    matchedPapersCount: 9,
  }),
  person(3, {
    name: 'Mira Tessaro',
    institution: 'Carrow Polytechnic',
    country: 'US',
    reason:
      'First author in 2024 on single-cell readouts of pooled screens in primary human CAR T cells; in vitro only.',
    orcid: '',
    keyPapers: [
      {
        title: 'Single-cell readout of pooled perturbations in CAR T cells',
        year: 2024,
        venue: '',
        url: '',
      },
    ],
    matchedPapersCount: 4,
  }),
  person(4, {
    name: 'Daniel Brannick-Wu',
    institution: 'Lakeshore Institute for Computational Biology',
    country: 'CA',
    reason:
      'Outside the US, but a close match: first author of an in vivo screen in primary human T cells (2024) and a method paper on library delivery (2022).',
    orcid: 'example',
    keyPapers: [
      {
        title: 'Compact guide libraries for in vivo T cell screens',
        year: 2024,
        venue: '',
        url: '',
      },
      {
        title: 'Delivering pooled libraries to primary human T cells',
        year: 2022,
        venue: '',
        url: '',
      },
    ],
    matchedPapersCount: 5,
  }),
  person(5, {
    name: 'Saskia Halvorsen-Ruiz',
    institution: 'Eastvale Technical University',
    country: 'US',
    reason:
      'Last author on pooled knockouts in primary human regulatory T cells (2023); the in vivo work is in mouse cells.',
    orcid: '',
    keyPapers: [
      {
        title: 'Pooled knockout screens in human regulatory T cells',
        year: 2023,
        venue: '',
        url: '',
      },
      { title: 'Arrayed editing of primary T cells at scale', year: 2022, venue: '', url: '' },
    ],
    matchedPapersCount: 3,
  }),
  person(6, {
    name: 'Rafael Dushane',
    institution: 'Halden Research Centre',
    country: 'CH',
    reason:
      'Outside the US; first author in 2024 on screens for cytokine resistance in primary human T cells, in vitro.',
    orcid: 'example',
    keyPapers: [
      {
        title: 'A screen for resistance to suppressive cytokines in human T cells',
        year: 2024,
        venue: '',
        url: '',
      },
    ],
    matchedPapersCount: 2,
  }),
];
