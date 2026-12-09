import { expect, test, type Request } from '@playwright/test';

const GRANT_FEED = '/api/grant_feed/';
const FUNDING_FEED = '/api/funding_feed/';

/**
 * A sort change refetches immediately, unlike a first page load, so these waits
 * are capped well below the test timeout. A broken control then reports in
 * seconds instead of consuming the whole budget, twice over once CI retries.
 */
const SORT_CHANGE_TIMEOUT = 15_000;

/**
 * Neither list writes its sort or status to the URL, so the request the
 * frontend builds is the only place they are observable. Matching on pathname
 * keeps this working whichever origin NEXT_PUBLIC_API_URL points at.
 */
function feedRequest(pathname: string, params: Record<string, string>) {
  return (request: Request) => {
    const url = new URL(request.url());
    return (
      url.pathname === pathname &&
      Object.entries(params).every(([name, value]) => url.searchParams.get(name) === value)
    );
  };
}

test('the RFP page renders open RFPs from the API', async ({ page }) => {
  await page.goto('/fund');

  // A failed fetch is swallowed in favour of the empty state rather than an
  // error page, so assert that state is absent too.
  await expect(page.getByTestId('rfp-card').first()).toBeVisible();
  await expect(page.getByText('No open RFPs right now')).toHaveCount(0);
});

test('the RFP page loads closed RFPs under the open ones', async ({ page }) => {
  // Closed RFPs load once their section nears the screen, which on a short
  // page is straight away, so the wait starts before the page does.
  const closed = page.waitForRequest(feedRequest(GRANT_FEED, { status: 'CLOSED' }));
  await page.goto('/fund');
  await page.getByRole('heading', { name: 'Closed RFPs' }).scrollIntoViewIfNeeded();
  await closed;

  const section = page.getByRole('region', { name: 'Closed RFPs' });
  await expect(section.getByTestId('rfp-card').first()).toBeVisible();
});

test('the proposals page renders proposals from the API', async ({ page }) => {
  await page.goto('/proposals');

  await expect(page.getByTestId('proposal-card').first()).toBeVisible();
  await expect(page.getByText('No proposals raising money right now')).toHaveCount(0);
});

test('the proposals page can be sorted by newest', async ({ page }) => {
  // This list defaults to 'best', so choosing Newest is already a real change
  // of order and needs no round trip to mean something.
  const initialBest = page.waitForRequest(
    feedRequest(FUNDING_FEED, { fundraise_status: 'OPEN', ordering: 'best' })
  );
  await page.goto('/proposals');
  await initialBest;

  // The funded proposals under them are newest first too, so match the open ones.
  const byNewest = page.waitForRequest(
    feedRequest(FUNDING_FEED, { fundraise_status: 'OPEN', ordering: 'newest' }),
    { timeout: SORT_CHANGE_TIMEOUT }
  );
  await page
    .getByRole('group', { name: 'Sort proposals' })
    .getByRole('button', { name: 'Newest' })
    .click();
  await byNewest;

  await expect(page.getByTestId('proposal-card').first()).toBeVisible();
});
