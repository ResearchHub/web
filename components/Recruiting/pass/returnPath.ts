import { RECRUITING_HOME_PATH, RECRUITING_SEARCH_PATH } from '../recruitingRoutes';

/** The query parameter saying what the user did on Stripe's page. */
export const PASS_OUTCOME_PARAM = 'pass';

/** Back from the billing page, where something may have changed. */
export const PASS_OUTCOME_MANAGED = 'managed';

/**
 * Where Stripe sends the user back to: this page, without a previous
 * outcome, and with `outcome` when given. (The server adds checkout's own.)
 */
export function currentReturnPath(outcome?: string): string {
  const inTool = window.location.pathname.startsWith(`${RECRUITING_HOME_PATH}/`);
  const params = new URLSearchParams(inTool ? window.location.search : '');
  params.delete(PASS_OUTCOME_PARAM);
  if (outcome) params.set(PASS_OUTCOME_PARAM, outcome);
  const query = params.toString();
  const path = inTool ? window.location.pathname : RECRUITING_SEARCH_PATH;
  return `${path}${query ? `?${query}` : ''}`;
}
