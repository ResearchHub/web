/**
 * What the landing page shows as examples, and the figures it quotes.
 *
 * Every person, company and paper below is FICTIONAL. Do not swap in real
 * people. They carry only what the tool has about someone (no job titles,
 * cities or photos), so the example looks like a list it could build.
 */

/**
 * OpenAlex's totals on 2026-12-01, rounded down: 98.4M authors, 297.7M works,
 * and 45.8M authors with a topic in its life or health sciences domains.
 */
export const RESEARCHERS = '98 million';
export const LIFE_SCIENCE_RESEARCHERS = '45 million';
export const PUBLISHED_WORKS = '297 million';

/** The hero's example: spoken first, then a typed follow-up. */
export const SPOKEN_BRIEF =
  'I need protein engineers who have actually run yeast display campaigns, working in industry right now';
export const TYPED_FOLLOW_UP =
  '6 to 10 years of experience, based in the US, published in the last 3 years';
export const READ_FILTERS: readonly string[] = [
  'Sector: Industry',
  'Experience: 6–10 years',
  'Country: United States',
  'Published: Last 3 years',
];

export interface ExamplePerson {
  readonly name: string;
  readonly company: string;
  readonly years: number;
  readonly papers: number;
  readonly paperTitle: string;
  readonly paperYear: number;
}

export const EXAMPLE_PEOPLE: readonly ExamplePerson[] = [
  {
    name: 'Rachel Brennan',
    company: 'Brightwell Therapeutics',
    years: 9,
    papers: 4,
    paperTitle: 'Deep yeast-display libraries for affinity maturation of a cytokine trap',
    paperYear: 2024,
  },
  {
    name: 'Andre Holloway',
    company: 'Corvane Bio',
    years: 7,
    papers: 3,
    paperTitle: 'Yeast surface display selection of pH-dependent antibodies',
    paperYear: 2024,
  },
  {
    name: 'Emily Sandoval',
    company: 'Tessaly Biologics',
    years: 6,
    papers: 2,
    paperTitle: 'Mapping stability landscapes by yeast display and deep sequencing',
    paperYear: 2025,
  },
];

/** A broad field, and the same search as the tool can take it. */
export const SPECIFICS: ReadonlyArray<{ broad: string; exact: readonly string[] }> = [
  { broad: 'Oncology', exact: ['Radiation oncology', 'Patient trials', '11+ years'] },
  { broad: 'Protein engineer', exact: ['Yeast display', '6–10 years', 'Industry'] },
  { broad: 'Genomics', exact: ['Single-cell genomics', 'Last author', 'Last 3 years'] },
];

/** Briefs to try, under the box at the end of the page. */
export const EXAMPLE_BRIEFS: readonly string[] = [
  'Protein engineers with hands-on yeast display, 6 to 10 years of experience, now in industry, United States',
  'Radiation oncology clinical leads with papers from patient trials and more than 10 years of experience',
  'Single-cell genomics leads who have published as last author in the last three years',
  'CAR-T scientists who have published on potency assays and manufacturing scale-up',
];

// ---- the endless results list the page is set against ----

const ROW_NAMES = [
  'Daniel Reyes',
  'Priya Raman',
  'Tomasz Zielinski',
  'Aiko Tanabe',
  'Marcus Bell',
  'Sofia Lindqvist',
  'Andre Holloway',
  'Kwame Mensah',
  'Elena Petrova',
  'Jun Seo',
  'Hannah Whitfield',
  'Rachel Brennan',
  'Omar Haddad',
  'Chloe Bernard',
  'Rafael Costa',
  'Mei-Ling Wu',
  'Jonas Keller',
  'Emily Sandoval',
  'Anjali Mehta',
  'Peter Novak',
  'Grace Adeyemi',
  'Lucas Moreau',
];
const ROW_TITLES = [
  'Protein Engineer II',
  'Scientist, Protein Sciences',
  'Senior Research Associate',
  'Research Scientist',
  'Scientist I, Discovery',
  'Associate Scientist',
  'Principal Scientist',
  'Protein Engineer',
];
const ROW_COMPANIES = [
  'Northgate Bio',
  'Helix and Vane',
  'Calder Therapeutics',
  'Arden Labs',
  'Stratum Biologics',
  'Quill Biosciences',
  'Meridian Proteins',
  'Osprey Bio',
];
const ROW_NOTES = [
  '500+ connections',
  'Open to work',
  'Bay Area',
  'Active this week',
  'Boston',
  'Saved twice',
  'San Diego',
  'Seattle',
];
const ROW_TAGS = ['protein', 'PhD', 'biology', 'R&D', 'biotech'];

export const ENDLESS_ROWS = ROW_NAMES.map((name, i) => ({
  name,
  title: ROW_TITLES[(i * 3) % ROW_TITLES.length],
  company: ROW_COMPANIES[(i * 5) % ROW_COMPANIES.length],
  note: ROW_NOTES[(i * 3 + 1) % ROW_NOTES.length],
  tag: ROW_TAGS[i % ROW_TAGS.length],
}));

/** The crowded filter rail beside it: how wide each label is, in percent; 0 starts a group. */
export const FILTER_RAIL = [62, 48, 71, 55, 0, 66, 43, 58, 74, 0, 51, 69, 46, 60, 0, 57, 72, 49];
