/**
 * The homepage's page box: 1320px at most, with 16px gutters on phones and
 * 32px from tablet up. Pages that spread over the whole width (the homepage,
 * the changelog) and their bands keep their content in it, and so do the
 * journal, peer reviews and the wallet, whose sidebar sits where the
 * homepage's Activity does.
 */
export const PAGE_CONTAINER = 'mx-auto w-full max-w-[1320px] px-4 tablet:!px-8';

/**
 * A one-column page's box, centered: 900px at most inside the same gutters,
 * the width of the homepage's main column and of a post's text (56rem). My
 * funding, /fund, /proposals and the work pages (papers, proposals, RFPs) all
 * use it, a work page's right sidebar included, so their edges line up from
 * page to page. The covers, heroes and tab bars over such a page use it too.
 */
export const COLUMN_CONTAINER = 'mx-auto w-full max-w-[964px] px-4 tablet:!px-8';

/**
 * Two columns from 1024px up: the main one, then a narrow one (300px, 320px
 * from 1200px) 36px to its right. Use with `grid gap-x-9`, in either box
 * above: the homepage's, for its Activity and the journal's and peer reviews'
 * heroes and sidebars, or a one-column page's for a work page's sidebar and
 * the hero over My funding.
 */
export const PAGE_COLUMNS =
  'lg:!grid-cols-[minmax(0,1fr)_300px] wide:!grid-cols-[minmax(0,1fr)_320px]';

/**
 * A document page's box: 1180px at most inside the same gutters. The
 * registered report and the header over it use it, with EDGE_SIDEBAR_COLUMNS.
 */
export const DOCUMENT_CONTAINER = 'mx-auto w-full max-w-[1180px] px-4 tablet:!px-8';

/**
 * A cover page's box, an RFP's: 1012px at most inside the same gutters, with
 * EDGE_SIDEBAR_COLUMNS from 1024px up and the main column 860px at most below
 * that. The cover and the tabs over it span it (see WorkCover).
 */
export const COVER_CONTAINER = 'mx-auto w-full max-w-[1012px] px-4 tablet:!px-8';

/**
 * Two columns from 1024px up, in DOCUMENT_CONTAINER or COVER_CONTAINER: a
 * 320px sidebar against the box's right edge, over its gutter, and 32px from
 * it the main column, which takes the rest (796px in the full document box,
 * 628px in the cover box). Use with `lg:grid`.
 */
export const EDGE_SIDEBAR_COLUMNS = 'lg:-mr-8 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-x-8';

/**
 * An author's profile, in DOCUMENT_CONTAINER: the person in a 290px column on
 * the left from 1024px up, 56px from their work, which takes the rest. Use
 * with `lg:grid`.
 */
export const PROFILE_COLUMNS = 'lg:grid-cols-[290px_minmax(0,1fr)] lg:gap-x-14';

/** How wide a page is (PageLayout's `contentWidth`); the header over it follows. */
export type ContentWidth = 'default' | 'narrow' | 'document' | 'cover';

/** Each page width's box (PageLayout's `contentWidth`). */
export const PAGE_BOX: Record<ContentWidth, string> = {
  default: PAGE_CONTAINER,
  narrow: COLUMN_CONTAINER,
  document: DOCUMENT_CONTAINER,
  cover: COVER_CONTAINER,
};

/**
 * The row a work's cover, and the page tabs under it, sit in over a cover
 * page: edge to edge on a phone, then the 1012px box from the main column's
 * left edge to the sidebar's right one, which is the box's edge from lg,
 * where the sidebar shows. Below lg what's inside stops at 860px
 * (COVER_ROW_BOX), as the column under it does.
 */
export const COVER_ROW = 'mx-auto w-full max-w-[1012px] tablet:!px-8 lg:!pr-0';
export const COVER_ROW_BOX = 'tablet:!max-w-[860px] lg:!max-w-none';
