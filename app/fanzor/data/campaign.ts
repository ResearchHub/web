import landings from '@/components/RfpLanding/landings.json';

export const FANZOR_POST_ID = landings.find(({ slug }) => slug === 'fanzor')?.productionPostId;
export const FANZOR_GOAL_USD = 120_000;
