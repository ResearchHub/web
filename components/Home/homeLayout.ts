/** The homepage's two columns from 1024px up: the main one, and the narrow one Activity runs down. */
export const HOME_COLUMNS =
  'lg:!grid-cols-[minmax(0,1fr)_300px] wide:!grid-cols-[minmax(0,1fr)_320px]';

/** The small heading over the narrow column's parts: The ResearchHub Process, Activity. */
export const HOME_COLUMN_LABEL = 'text-xs font-semibold uppercase tracking-wider text-gray-500';

/**
 * Who the homepage is for. A signed-out visitor gets the hero beside the
 * ResearchHub Process; a member gets the hero alone, with a one-line prompt.
 */
export type HomeAudience = 'visitor' | 'member';
