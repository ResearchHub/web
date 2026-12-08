/**
 * The homepage's page box: 1320px at most, with 16px gutters on phones and
 * 32px from tablet up. Pages that spread over the whole width (the homepage,
 * the changelog) and their bands keep their content in it.
 */
export const PAGE_CONTAINER = 'mx-auto w-full max-w-[1320px] px-4 tablet:!px-8';

/**
 * A one-column page's box, centered: 900px at most inside the same gutters,
 * the width of the homepage's main column and of a post's text (56rem). The
 * covers, heroes and tab bars over such a page use it too, so their edges
 * line up with the column.
 */
export const COLUMN_CONTAINER = 'mx-auto w-full max-w-[964px] px-4 tablet:!px-8';

/**
 * The homepage's two columns from 1024px up: the main one, then a narrow one
 * (300px, 320px from 1200px) 36px to its right. Use with `grid gap-x-9`.
 */
export const PAGE_COLUMNS =
  'lg:!grid-cols-[minmax(0,1fr)_300px] wide:!grid-cols-[minmax(0,1fr)_320px]';
