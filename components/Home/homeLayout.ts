import { PAGE_COLUMNS } from '@/app/layouts/pageWidth';

/** The homepage's two columns from 1024px up: the main one, and the narrow one Activity runs down. */
export const HOME_COLUMNS = PAGE_COLUMNS;

/** The small heading over the narrow column's parts: The ResearchHub Process, Activity. */
export const HOME_COLUMN_LABEL = 'text-xs font-semibold uppercase tracking-wider text-gray-500';

/**
 * Who the homepage is for. A signed-out visitor gets the hero beside the
 * ResearchHub Process; a member gets the hero alone, with a one-line prompt.
 */
export type HomeAudience = 'visitor' | 'member';
