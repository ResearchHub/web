import { PAGE_COLUMNS } from '@/app/layouts/pageWidth';

/** The homepage's two columns from 1024px up: the main one, and the narrow one Activity runs down. */
export const HOME_COLUMNS = PAGE_COLUMNS;

/** The small heading over the narrow column: Latest activity. */
export const HOME_COLUMN_LABEL = 'text-xs font-semibold uppercase tracking-wider text-gray-500';

/**
 * Who the homepage is for. Both get the hero; a member can close it, and
 * a visitor gets a band inviting them to sign up at the end of the page.
 */
export type HomeAudience = 'visitor' | 'member';
