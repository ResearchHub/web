/**
 * Funding pools: `/pools` and their homepage section. Off unless this is set, so
 * they can be merged before anyone sees them. Without it `/pools` is a 404 and
 * the homepage is unchanged.
 */
export const TOPIC_POOLS_ON = process.env.NEXT_PUBLIC_TOPIC_POOLS === 'on';
