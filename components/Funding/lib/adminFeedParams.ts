/**
 * The URL switches behind the moderators' shield menu on /fund and
 * /proposals (IncludePrivateProposalsControl). Kept out of the menu's
 * client module so the pages can read them on the server.
 */

/** Adds private proposals to the funding feed. */
export const INCLUDE_PRIVATE_PARAM = 'include_private';

/** Reveals the Foundation RFPs that /fund hides for being under the funding minimum. */
export const SHOW_ALL_RFPS_PARAM = 'show_all_rfps';

export function isTrueParam(value: string | string[] | null | undefined): boolean {
  return value === 'true' || value === '1';
}
