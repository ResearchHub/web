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
  'Senior machine learning scientist for a protein design team. Looking for people who have published on protein language models or structure prediction in the last five years, ideally with open-source code. Europe or North America.';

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
  // No email column in the example: lookup is a pass feature, not shown here.
  email: '',
  emailSourceUrl: '',
  emailStatus: 'none',
  // Not shown in the table, so not made up here.
  sector: null,
  firstPaperYear: null,
  experienceYears: null,
  ...fields,
});

export const EXAMPLE_PEOPLE: RecruitingPerson[] = [
  person(1, {
    name: 'Ilse Varnholt',
    institution: 'Altmoor Institute of Technology',
    country: 'DE',
    reason:
      'Leads a group on protein language models; first author of two structure prediction papers since 2022, both with released code.',
    orcid: 'example',
    keyPapers: [
      {
        title: 'Sequence-only folding with sparse attention priors',
        year: 2024,
        venue: '',
        url: '',
      },
      { title: 'Scaling laws for protein language models', year: 2023, venue: '', url: '' },
      {
        title: 'Benchmarking structure predictors on designed proteins',
        year: 2022,
        venue: '',
        url: '',
      },
    ],
    matchedPapersCount: 9,
  }),
  person(2, {
    name: 'Tomas Okafor-Lind',
    institution: 'University of Westmere',
    country: 'CA',
    reason:
      'Postdoc whose recent work fine-tunes protein language models for binder design; maintains an open-source design toolkit.',
    orcid: 'example',
    keyPapers: [
      {
        title: 'Fine-tuning language models for de novo binder design',
        year: 2025,
        venue: '',
        url: '',
      },
      { title: 'An open toolkit for inverse folding', year: 2024, venue: '', url: '' },
    ],
    matchedPapersCount: 5,
  }),
  person(3, {
    name: 'Mira Tessaro',
    institution: 'Carrow Polytechnic',
    country: 'IT',
    reason:
      'Works on structure prediction for antibodies; several papers on loop modelling, most with code and benchmarks.',
    orcid: '',
    keyPapers: [
      {
        title: 'Antibody loop modelling with geometric transformers',
        year: 2024,
        venue: '',
        url: '',
      },
      { title: 'A benchmark for antibody structure prediction', year: 2023, venue: '', url: '' },
    ],
    matchedPapersCount: 6,
  }),
  person(4, {
    name: 'Daniel Brannick-Wu',
    institution: 'Lakeshore Institute for Computational Biology',
    country: 'US',
    reason:
      'Senior author on protein language model pretraining papers; moved from structure prediction to design in 2023.',
    orcid: 'example',
    keyPapers: [
      {
        title: 'Pretraining objectives for protein sequence models',
        year: 2023,
        venue: '',
        url: '',
      },
      { title: 'Learned priors for protein backbone generation', year: 2024, venue: '', url: '' },
      { title: 'Evolutionary context without alignments', year: 2021, venue: '', url: '' },
    ],
    matchedPapersCount: 11,
  }),
  person(5, {
    name: 'Saskia Halvorsen-Ruiz',
    institution: 'Eastvale Technical University',
    country: 'NL',
    reason:
      'PhD finishing in 2026; thesis on uncertainty in structure prediction, with two first-author papers and public code.',
    orcid: '',
    keyPapers: [
      {
        title: 'Calibrated confidence for predicted protein structures',
        year: 2025,
        venue: '',
        url: '',
      },
      {
        title: 'When do structure predictors fail on designed sequences?',
        year: 2024,
        venue: '',
        url: '',
      },
    ],
    matchedPapersCount: 3,
  }),
  person(6, {
    name: 'Rafael Dushane',
    institution: 'Halden Research Centre',
    country: 'CH',
    reason:
      'Industry-facing research scientist; papers on protein language model embeddings for stability and expression.',
    orcid: 'example',
    keyPapers: [
      { title: 'Embedding-based prediction of protein stability', year: 2024, venue: '', url: '' },
      { title: 'Expression-aware sequence design', year: 2023, venue: '', url: '' },
    ],
    matchedPapersCount: 4,
  }),
];
