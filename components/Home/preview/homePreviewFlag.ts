/** Previews of the homepage's states, for showing them to the team: on in development and on preview deploys. */
export const HOME_PREVIEWS_ENABLED =
  process.env.NODE_ENV !== 'production' || process.env.NEXT_PUBLIC_VERCEL_ENV === 'preview';

/** The query parameter that picks a preview: `/?as=funder`. */
export const HOME_PREVIEW_PARAM = 'as';

/** The query parameter that picks how the visitor's hero switches sides: `/?switch=cards`. */
export const HOME_SIDE_SWITCH_PARAM = 'switch';
