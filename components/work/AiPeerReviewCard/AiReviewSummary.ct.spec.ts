import '@/playwright.components.setup';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test, type Page } from '@playwright/test';
import { transformProposalReview, type ProposalReview } from '@/types/aiPeerReview';
import type { Comment } from '@/types/comment';
import { AiReviewSummary, isAiReviewNotCounted } from './AiReviewSummary';

const category = (score: number, items: number) => ({
  score,
  items: Object.fromEntries(
    Array.from({ length: items }, (_, i) => [`item_${i}`, { decision: 'Yes' }])
  ),
});

const RATIONALE =
  'A cheap field test would change how herds are screened. The accuracy claims need a named reference test.';

const resultData = {
  categories: {
    overall_impact: { ...category(4, 4), rationale: RATIONALE },
    importance_significance_innovation: category(4, 4),
    rigor_and_feasibility: category(2, 6),
    additional_review_criteria: category(3, 5),
  },
};

/** Today's API: no `is_assessed`, no template. */
const todaysReview = { status: 'completed', overall_score_numeric: 3, result_data: resultData };
/** Written, waiting for an editor. */
const inReviewReview = {
  ...todaysReview,
  is_assessed: false,
  template_key: 'field_study',
  template_label: 'Field study',
};
/** The editor has finished (after the award). */
const awardedReview = { ...inReviewReview, is_assessed: true };

const comment = (isAssessed?: boolean) =>
  ({ raw: { review: isAssessed === undefined ? {} : { is_assessed: isAssessed } } }) as Comment;

async function renderSummary(page: Page, raw: Record<string, unknown>, isOpen = false) {
  const review = transformProposalReview(raw) as ProposalReview;
  const element = h(AiReviewSummary, {
    score: 3,
    notCounted: isAiReviewNotCounted(review, comment()),
    categories: review.categoryScores,
    isFullReviewOpen: isOpen,
    fullReviewId: 'full-review',
    onToggleFullReview: () => {},
  });
  await page.setContent(`<main>${renderToStaticMarkup(element)}</main>`);
}

test.describe('AI review scores', () => {
  test('reads the category scores from result_data', () => {
    const review = transformProposalReview(todaysReview);
    expect(review.categoryScores).toEqual([
      { key: 'overall_impact', score: 4, itemCount: 4, rationale: RATIONALE },
      { key: 'importance_significance_innovation', score: 4, itemCount: 4, rationale: null },
      { key: 'rigor_and_feasibility', score: 2, itemCount: 6, rationale: null },
      { key: 'additional_review_criteria', score: 3, itemCount: 5, rationale: null },
    ]);
    expect(transformProposalReview({ status: 'completed' }).categoryScores).toEqual([]);
  });

  test('counts as not counted only on an explicit false', () => {
    const r = (raw: Record<string, unknown>) => transformProposalReview(raw);
    expect(isAiReviewNotCounted(r(todaysReview), comment())).toBe(false);
    expect(isAiReviewNotCounted(r(todaysReview), comment(true))).toBe(false);
    expect(isAiReviewNotCounted(r(todaysReview), comment(false))).toBe(true);
    expect(isAiReviewNotCounted(r(inReviewReview), comment(true))).toBe(true);
    expect(isAiReviewNotCounted(r(awardedReview), comment(false))).toBe(false);
    expect(isAiReviewNotCounted(null, comment())).toBe(false);
  });
});

test.describe('AI review summary', () => {
  test("today's API: the score and bars, no chips", async ({ page }) => {
    await renderSummary(page, todaysReview);
    await expect(page.getByText('3.0')).toBeVisible();
    await expect(page.getByText('Not counted yet')).toHaveCount(0);
    await expect(page.getByRole('img', { name: 'Rigor and feasibility, 2 of 5' })).toBeAttached();
    await expect(page.getByRole('listitem')).toHaveCount(3);
  });

  test('Overall impact leads, bold and larger, above the other bars', async ({ page }) => {
    await renderSummary(page, todaysReview);
    const lead = page.getByTestId('ai-review-overall-impact');
    await expect(lead.getByText('Overall impact', { exact: true })).toHaveClass(/font-bold/);
    await expect(lead.getByText('Overall impact', { exact: true })).toHaveClass(/text-lg/);
    await expect(lead.getByRole('img', { name: 'Overall impact, 4 of 5' })).toBeAttached();
    await expect(lead.getByText(RATIONALE)).toBeVisible();
    await expect(page.getByRole('listitem').filter({ hasText: 'Overall impact' })).toHaveCount(0);
    const leadBox = await lead.boundingBox();
    const listBox = await page.getByRole('list').boundingBox();
    expect(leadBox!.y).toBeLessThan(listBox!.y);
  });

  test('without an Overall impact category, every category is a bar', async ({ page }) => {
    const { overall_impact: _omit, ...rest } = resultData.categories;
    await renderSummary(page, { ...todaysReview, result_data: { categories: rest } });
    await expect(page.getByTestId('ai-review-overall-impact')).toHaveCount(0);
    await expect(page.getByRole('listitem')).toHaveCount(3);
  });

  test('waiting for an editor: "Not counted yet", no template line', async ({ page }) => {
    await renderSummary(page, inReviewReview);
    await expect(page.getByText('Not counted yet')).toBeVisible();
    await expect(page.getByText(/Template|items/)).toHaveCount(0);
    const toggle = page.getByRole('button', { name: 'Show the full review' });
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(toggle).toHaveAttribute('aria-controls', 'full-review');
  });

  test('after the award: counted', async ({ page }) => {
    await renderSummary(page, awardedReview, true);
    await expect(page.getByText('Not counted yet')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Hide the full review' })).toBeVisible();
  });
});
