import '@/playwright.components.setup';
import { createElement as h, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test, type Page } from '@playwright/test';
import { transformProposalReview, type ProposalReview } from '@/types/aiPeerReview';
import { KeyInsightsSection, KeyInsightsSidebarCard } from './KeyInsightsCards';
import { KeyInsightsDetails, KeyInsightsSummary } from './KeyInsightsContent';
import { buildKeyInsightsView, keyInsightsStamp, splitTldr } from './keyInsights';
import { finalReview, inReviewReview, plainReview } from './keyInsightsFixtures';
import { keyInsightsFacts } from './ProposalKeyInsights';
import { KeyInsightsEditedNotice } from './KeyInsightsEditedNotice';

async function render(page: Page, element: ReactElement) {
  await page.setContent(`<main>${renderToStaticMarkup(element)}</main>`);
}

function cardProps(raw: Record<string, unknown>) {
  const review = transformProposalReview(raw) as ProposalReview;
  const view = buildKeyInsightsView(review);
  if (!view) throw new Error('fixture has no insights');
  return {
    view,
    facts: keyInsightsFacts(18000, review.keyInsight?.facts ?? []),
    stamp: keyInsightsStamp(review),
    bountyLabel: 'Review bounty · $150',
    onShowTab: () => {},
  };
}

test.describe('transformProposalReview', () => {
  test("reads today's API: every insight clear, from the AI, with nothing new", () => {
    const review = transformProposalReview(plainReview);
    const items = review.keyInsight?.items ?? [];
    expect(items).toHaveLength(7);
    for (const item of items) {
      expect(item).toMatchObject({
        state: 'clear',
        source: 'ai',
        section: null,
        checks: [],
        bountyId: null,
        suggestedOutcome: null,
      });
    }
    expect(review.keyInsight?.facts).toEqual([]);
    expect(review.isAssessed).toBeNull();
    expect(review.templateLabel).toBeNull();
  });

  test('reads the new fields', () => {
    const review = transformProposalReview(finalReview);
    const items = review.keyInsight?.items ?? [];
    expect(items.map((i) => i.state)).toEqual([
      'clear',
      'clear',
      'clear',
      'confirmed',
      'clear',
      'confirmed',
      'clear',
      'not_confirmed',
      'confirmed',
      'removed',
    ]);
    expect(items[3]).toMatchObject({ section: 'Methods', bountyId: 31 });
    expect(items[3].checks[0]).toMatchObject({
      verdict: 'agree',
      commentId: 901,
      reviewer: { name: 'Lena Vogel', profileImage: null },
    });
    expect(items[8].source).toBe('review');
    expect(review.isAssessed).toBe(true);
    expect(review.templateLabel).toBe('Field study');
    expect(review.keyInsight?.facts).toHaveLength(3);
  });

  test('reads an unknown state as clear and drops checks with no verdict', () => {
    const review = transformProposalReview({
      status: 'completed',
      key_insight: {
        tldr: 'x',
        items: [
          {
            id: 1,
            item_type: 'strength',
            label: 'a',
            description: 'b',
            order: 0,
            state: 'archived',
            checks: [{ comment_id: 1, user_id: 2, verdict: 'maybe' }],
          },
        ],
      },
    });
    expect(review.keyInsight?.items[0]).toMatchObject({ state: 'clear', checks: [] });
  });
});

test.describe('buildKeyInsightsView', () => {
  test('is empty without a finished AI review', () => {
    expect(buildKeyInsightsView(null)).toBeNull();
    expect(
      buildKeyInsightsView(transformProposalReview({ ...plainReview, status: 'processing' }))
    ).toBeNull();
  });

  test('after the award, leaves out removed and not confirmed', () => {
    const view = buildKeyInsightsView(transformProposalReview(finalReview));
    expect(view).toMatchObject({ stage: 'final', inReviewCount: 0 });
    expect(view?.strengths).toHaveLength(3);
    expect(view?.weaknesses.map((i) => i.label)).toEqual([
      'Reference test is not named',
      'Budget leaves out field costs',
      "Sample size isn't justified",
      'No animal-use approval',
      "Cross-reaction isn't tested",
    ]);
    expect(view?.inReview).toEqual([]);
    expect(view?.notConfirmed).toHaveLength(1);
  });

  test('points with reviewers leave their group until decided', () => {
    const view = buildKeyInsightsView(transformProposalReview(inReviewReview));
    expect(view?.strengths).toHaveLength(3);
    expect(view?.weaknesses.map((i) => i.label)).toEqual([
      'Budget leaves out field costs',
      'No animal-use approval',
    ]);
    expect(view?.inReview.map((i) => i.label)).toEqual([
      'Reference test is not named',
      "Sample size isn't justified",
      'Herd conditions may skew results',
    ]);
  });
});

test.describe('keyInsightsFacts', () => {
  test('"Asks" comes from the funding goal, ahead of the AI\'s facts', () => {
    const ai = [
      { label: 'Asks', value: '$1' },
      { label: 'Runs', value: '12 months' },
    ];
    expect(keyInsightsFacts(18000, ai)).toEqual([
      { label: 'Asks', value: '$18,000' },
      { label: 'Runs', value: '12 months' },
    ]);
    expect(keyInsightsFacts(undefined, ai)).toEqual([{ label: 'Runs', value: '12 months' }]);
    expect(keyInsightsFacts(0, [])).toEqual([]);
  });
});

test.describe('splitTldr', () => {
  test('splits the first sentence from the rest', () => {
    expect(splitTldr('One thing. Two things.')).toEqual(['One thing.', 'Two things.']);
    expect(splitTldr('Only one sentence.')).toEqual(['Only one sentence.', '']);
    expect(splitTldr('Costs $1.5 million. It runs 2 years.')).toEqual([
      'Costs $1.5 million.',
      'It runs 2 years.',
    ]);
  });
});

test.describe('Key insights section', () => {
  test('no review yet: closed, the counts and no review labels', async ({ page }) => {
    await render(page, h(KeyInsightsSection, cardProps(plainReview)));
    const section = page.getByRole('region', { name: 'Key insights' });
    await expect(section.getByRole('heading', { name: 'Key insights' })).toBeVisible();
    await expect(section.getByText('A 12-month field test')).toBeVisible();
    await expect(section.getByText('The test is promising')).toBeAttached();
    await expect(
      section.getByRole('img', { name: '3 strengths and 4 weaknesses.' })
    ).toBeAttached();
    await expect(section.locator('[data-state="clear"]')).toHaveCount(7);

    const toggle = section.getByRole('button', { name: 'Show all 7' });
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(section.getByText('Reference test is not named')).toBeHidden();
    await expect(section.getByText(/in review/i)).toHaveCount(0);
    await expect(section.getByText('Beta')).toHaveCount(0);
  });

  test('"Show all" counts every point, in review too', async ({ page }) => {
    await render(page, h(KeyInsightsSection, cardProps(inReviewReview)));
    await expect(page.getByRole('button', { name: 'Show all 8' })).toBeVisible();
  });

  test('no review yet, opened: every insight, none labelled, and no review strip', async ({
    page,
  }) => {
    await render(page, h(KeyInsightsSection, { ...cardProps(plainReview), defaultOpen: true }));
    const section = page.getByRole('region', { name: 'Key insights' });
    await expect(section.getByRole('button', { name: 'Hide' })).toHaveAttribute(
      'aria-expanded',
      'true'
    );
    await expect(section.getByRole('listitem')).toHaveCount(7);
    await expect(
      section.getByText(/In review|Confirmed by reviewers|Added from a review/)
    ).toHaveCount(0);
    await expect(section.getByText(/reviews in|Reviewed by/)).toHaveCount(0);
    await expect(section.getByText('Asks', { exact: true })).toBeVisible();
    await expect(section.getByText('Runs', { exact: true })).toHaveCount(0);
    await expect(section.getByText('Written by AI · Nov 12')).toBeVisible();
    await expect(section.getByRole('button', { name: 'Read the full AI review' })).toBeVisible();
  });

  test('in review: striped segments, the strip, and an "In review" group', async ({ page }) => {
    await render(page, h(KeyInsightsSection, { ...cardProps(inReviewReview), defaultOpen: true }));
    const section = page.getByRole('region', { name: 'Key insights' });
    await expect(
      section.getByRole('img', { name: '3 strengths and 2 weaknesses. 3 in review.' })
    ).toBeAttached();
    await expect(section.locator('[data-state="in_review"]')).toHaveCount(3);

    await expect(section.getByText('Asks', { exact: true })).toBeVisible();
    await expect(section.getByText('$18,000', { exact: true })).toBeVisible();
    await expect(section.getByText('3 points in review')).toBeVisible();
    await expect(section.getByText(/reviews in/)).toHaveCount(0);
    await expect(section.getByRole('button', { name: 'Review bounty · $150' })).toBeVisible();

    const groups = section.getByRole('heading', { level: 3 });
    await expect(groups).toHaveText(['Strengths3', 'Weaknesses2', 'In review3']);
    const inReview = section.locator('section').filter({
      has: page.getByRole('heading', { name: /^In review/ }),
    });
    await expect(inReview.getByRole('listitem')).toHaveCount(3);
    await expect(inReview.getByRole('listitem').first()).toContainText(
      'Reference test is not named'
    );
    await expect(section.getByText('Confirmed by reviewers', { exact: true })).toHaveCount(0);
  });

  test('after the award: no strip, AI summaries, not confirmed behind "Show"', async ({ page }) => {
    await render(page, h(KeyInsightsSection, { ...cardProps(finalReview), defaultOpen: true }));
    const section = page.getByRole('region', { name: 'Key insights' });
    await expect(section.locator('[data-state="in_review"]')).toHaveCount(0);
    await expect(section.getByText(/Reviewed by|points? in review|confirmed · /)).toHaveCount(0);
    await expect(
      section.getByRole('button', { name: /Read the reviews|Review bounty/ })
    ).toHaveCount(0);

    await expect(section.getByText('Confirmed by reviewers', { exact: true })).toHaveCount(2);
    await expect(section.getByText('Added from a review')).toHaveCount(1);

    // One box per decided point; a line per check that has a summary.
    const refTest = section
      .getByRole('listitem')
      .filter({ hasText: 'Reference test is not named' });
    await expect(refTest.getByText("Reviewers' answers, summarised by AI")).toBeVisible();
    await expect(refTest.getByText('Lena Vogel · Agree:')).toBeVisible();
    await expect(refTest.getByText('Kwame Mensah · Partly:')).toBeVisible();
    await expect(refTest.getByText('culture confirmation is needed to trust')).toBeVisible();
    // Never the full answer.
    await expect(section.getByText('Without culture confirmation the accuracy')).toHaveCount(0);

    const sample = section.getByRole('listitem').filter({ hasText: "Sample size isn't justified" });
    await expect(sample.getByText('Kwame Mensah · Agree:')).toBeVisible();
    await expect(sample.getByText(/Ana Ruiz/)).toHaveCount(0);

    // An open or undecided point has no box.
    await expect(section.getByText("Reviewers' answers, summarised by AI")).toHaveCount(3);
    // The section is a grey label after the text, not a link.
    await expect(
      section.locator('span.text-gray-500', { hasText: 'Methods' }).first()
    ).toBeVisible();
    await expect(section.getByRole('link')).toHaveCount(0);

    await expect(section.getByText('point was not confirmed by reviewers')).toBeVisible();
    await expect(section.getByRole('button', { name: 'Show', exact: true })).toHaveAttribute(
      'aria-expanded',
      'false'
    );
    await expect(section.getByText('Herd conditions may skew results')).toBeHidden();
    await expect(section.getByRole('heading', { level: 3 })).toHaveText([
      'Strengths3',
      'Weaknesses5',
    ]);
    await expect(section.getByText(/Approvals and admin|Template/)).toHaveCount(0);
    await expect(section.getByText('Written by AI · Nov 12 · updated Nov 19')).toBeVisible();
  });
});

test.describe('Key insights in the sidebar', () => {
  test('shows the summary and "Open", not the insights', async ({ page }) => {
    await render(page, h(KeyInsightsSidebarCard, cardProps(inReviewReview)));
    const card = page.getByRole('region', { name: 'Key insights' });
    await expect(card.getByRole('button', { name: 'Open' })).toHaveAttribute(
      'aria-haspopup',
      'dialog'
    );
    await expect(card.getByText('3 in review')).toBeVisible();
    await expect(card.getByText('Reference test is not named')).toHaveCount(0);
  });

  test("the panel's content: the same summary and insights", async ({ page }) => {
    const props = cardProps(finalReview);
    await render(
      page,
      h('div', null, h(KeyInsightsSummary, { view: props.view }), h(KeyInsightsDetails, props))
    );
    await expect(page.getByText('A 12-month field test')).toBeVisible();
    await expect(page.getByText("Cross-reaction isn't tested")).toBeVisible();
    await expect(page.getByText('Confirmed by reviewers', { exact: true })).toHaveCount(2);
  });
});

test.describe('Proposal edited after the insights (editors)', () => {
  const EDITED = '2026-11-27T15:00:00Z';
  const notice = (rerunState: 'idle' | 'sending' | 'started' | 'failed') =>
    h(KeyInsightsEditedNotice, { editedSince: EDITED, rerunState, onRerun: () => {} });

  test('reads proposal_edited_since and the ids a re-run needs', () => {
    const review = transformProposalReview({
      ...finalReview,
      unified_document_id: 88,
      grant_id: 12,
      proposal_edited_since: EDITED,
    });
    expect(review).toMatchObject({
      unifiedDocumentId: 88,
      grantId: 12,
      proposalEditedSince: EDITED,
    });
    expect(transformProposalReview(plainReview).proposalEditedSince).toBeNull();
  });

  test('the notice sits at the top of the section, with "Re-run"', async ({ page }) => {
    await render(
      page,
      h(KeyInsightsSection, { ...cardProps(finalReview), notice: notice('idle') })
    );
    const section = page.getByRole('region', { name: 'Key insights' });
    await expect(
      section.getByText(
        'Proposal edited Nov 27, after these insights. They update only when you re-run.'
      )
    ).toBeVisible();
    const rerun = section.getByRole('button', { name: 'Re-run' });
    await expect(rerun).toBeEnabled();
    const top = await section.boundingBox();
    const noticeBox = await section.getByText(/^Proposal edited/).boundingBox();
    const title = await section.getByRole('heading', { name: 'Key insights' }).boundingBox();
    expect(noticeBox!.y).toBeLessThan(title!.y);
    expect(noticeBox!.y - top!.y).toBeLessThan(20);
  });

  test('while sending, the button is busy', async ({ page }) => {
    await render(page, notice('sending'));
    await expect(page.getByRole('button', { name: 'Re-running…' })).toBeDisabled();
  });

  test('once started, the processing state replaces the button', async ({ page }) => {
    await render(page, notice('started'));
    await expect(page.getByRole('status')).toHaveText(
      'Re-running the AI review. The key insights update when it finishes.'
    );
    await expect(page.getByRole('button')).toHaveCount(0);
  });

  test('when the request fails, it says so and "Re-run" stays', async ({ page }) => {
    await render(page, notice('failed'));
    await expect(page.getByRole('alert')).toHaveText('The re-run did not start. Try again.');
    await expect(page.getByRole('button', { name: 'Re-run' })).toBeEnabled();
  });

  test('the sidebar card carries the notice too', async ({ page }) => {
    await render(
      page,
      h(KeyInsightsSidebarCard, { ...cardProps(finalReview), notice: notice('idle') })
    );
    await expect(page.getByRole('button', { name: 'Re-run' })).toBeVisible();
  });
});

test.describe("Reviewers' answers summarised by AI", () => {
  test('reads checks[].summary, null when missing', () => {
    const items = transformProposalReview(finalReview).keyInsight?.items ?? [];
    expect(items[3].checks.map((c) => c.summary)).toEqual([
      'The test is never named; culture confirmation is needed to trust the accuracy figures.',
      'The test and how samples reach a lab should be stated.',
    ]);
    expect(items[5].checks[1].summary).toBeNull();
  });

  test('no summaries yet: no box, and no fallback to the full answer', async ({ page }) => {
    const unsummarised = JSON.parse(
      JSON.stringify(finalReview).replace(/"summary":"[^"]*"/g, '"summary":null')
    );
    await render(page, h(KeyInsightsSection, { ...cardProps(unsummarised), defaultOpen: true }));
    const section = page.getByRole('region', { name: 'Key insights' });
    await expect(section.getByText("Reviewers' answers, summarised by AI")).toHaveCount(0);
    await expect(
      section.getByText(/Without culture confirmation|120 animals will not/)
    ).toHaveCount(0);
    await expect(section.getByText('Confirmed by reviewers', { exact: true })).toHaveCount(2);
  });

  test('a not confirmed point carries its summaries behind "Show"', async ({ page }) => {
    await render(page, h(KeyInsightsSection, { ...cardProps(finalReview), defaultOpen: true }));
    // The list is `hidden` until "Show", so role queries skip it.
    const herd = page.locator('li', { hasText: 'Herd conditions may skew results' });
    await expect(herd.getByText('Lena Vogel · Disagree:')).toBeAttached();
  });
});
