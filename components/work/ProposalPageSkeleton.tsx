import { PageLayout } from '@/app/layouts/PageLayout';
import { DOCUMENT_CONTAINER } from '@/app/layouts/pageWidth';
import { StickyActionBar } from '@/components/ui/StickyActionBar';
import { cn } from '@/utils/styles';

const BLOCK = 'rounded-lg bg-gray-100';

/**
 * The hero across the page, from tablet up: the RFP line, a
 * two-line title, the byline and its chips on the left, the picture on the
 * right, a hairline under it.
 */
function HeroSkeleton() {
  return (
    <div className="hidden animate-pulse border-b border-gray-200 bg-white tablet:block">
      <div className={cn(DOCUMENT_CONTAINER, 'py-6')}>
        <div className="lg:-mr-8 lg:grid lg:grid-cols-[minmax(0,1fr)_440px] lg:gap-x-10 xl:grid-cols-[minmax(0,1fr)_480px]">
          <div className="self-center">
            <div className={cn(BLOCK, 'h-4 w-64')} />
            <div className="mt-3 space-y-2">
              <div className={cn(BLOCK, 'h-7 w-full')} />
              <div className={cn(BLOCK, 'h-7 w-3/5')} />
            </div>
            <div className="mt-4 flex items-center gap-3">
              <div className="h-10 w-10 shrink-0 rounded-full bg-gray-100" />
              <div className="space-y-1.5">
                <div className={cn(BLOCK, 'h-4 w-32')} />
                <div className={cn(BLOCK, 'h-3.5 w-52')} />
              </div>
            </div>
            <div className="mt-3 flex gap-1.5">
              <div className={cn(BLOCK, 'h-[23px] w-44')} />
              <div className={cn(BLOCK, 'h-[23px] w-24')} />
              <div className={cn(BLOCK, 'h-[23px] w-28')} />
            </div>
          </div>
          <div className="mt-5 aspect-[3/1] rounded-xl bg-gray-100 lg:mt-0 lg:aspect-auto lg:h-full lg:min-h-[180px]" />
        </div>
      </div>
    </div>
  );
}

/** The light blue funding card: the total and goal, the bar, Fund and Review, two funders. */
function FundingCardSkeleton() {
  return (
    <div className="shrink-0 rounded-lg bg-primary-50 p-4">
      <div className="flex items-end justify-between">
        <div className="h-6 w-20 rounded bg-primary-100" />
        <div className="h-4 w-14 rounded bg-primary-100" />
      </div>
      <div className="mt-3.5 h-2 w-full rounded-full bg-white" />
      <div className="mt-3 flex justify-between">
        <div className="h-3.5 w-16 rounded bg-primary-100" />
        <div className="h-3.5 w-20 rounded bg-primary-100" />
      </div>
      <div className="mt-4 flex gap-2">
        <div className="h-12 flex-1 rounded-lg bg-primary-200" />
        <div className="h-12 flex-1 rounded-lg border border-gray-200 bg-white" />
      </div>
      <div className="mt-4 space-y-2.5 border-t border-primary-100 pt-3">
        {['w-28', 'w-24'].map((width) => (
          <div key={width} className="flex items-center gap-2.5">
            <div className="h-6 w-6 shrink-0 rounded-full bg-primary-100" />
            <div className={cn('h-3.5 rounded bg-primary-100', width)} />
            <div className="ml-auto h-3.5 w-10 rounded bg-primary-100" />
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * A proposal page while it loads, its parts where the page will put them:
 * from tablet up the hero across the page, then the tabs' rule and the text,
 * and from 1024px up the funding card, level with the tabs, over the activity
 * list. Phones have the cover image and the title's navy band at the top, edge
 * to edge, the RFP line, the byline and its chips under them, and the funding
 * bar at the bottom.
 */
export function ProposalPageSkeleton() {
  return (
    <PageLayout
      contentWidth="document"
      topBanner={<HeroSkeleton />}
      rightSidebarBare
      rightSidebar={
        <div className="flex h-full animate-pulse flex-col pb-4">
          {/* Level with the tabs, as the funding card is. */}
          <FundingCardSkeleton />
          <div className={cn(BLOCK, 'mt-6 h-5 w-20')} />
          <div className={cn(BLOCK, 'mt-3 min-h-[360px] flex-1')} />
        </div>
      }
    >
      <div className="animate-pulse">
        {/* Phones: the cover image, then the title on its navy band. */}
        <div className="-mx-4 -mt-4 tablet:hidden">
          <div className="h-[90px] bg-gray-100" />
          <div className="space-y-2.5 bg-navy px-4 py-5">
            <div className="h-7 w-full rounded-md bg-white/15" />
            <div className="h-7 w-full rounded-md bg-white/15" />
            <div className="h-7 w-full rounded-md bg-white/15" />
            <div className="h-7 w-1/2 rounded-md bg-white/15" />
          </div>
        </div>
        {/* Phones only: from tablet up the hero holds these. */}
        <div className="tablet:hidden">
          {/* The RFP line. */}
          <div className={cn(BLOCK, 'mt-3 h-4 w-56')} />
          {/* The byline: a face, the name and the headline. */}
          <div className="mt-5 flex items-center gap-3">
            <div className="h-10 w-10 shrink-0 rounded-full bg-gray-100" />
            <div className="space-y-1.5">
              <div className={cn(BLOCK, 'h-4 w-36')} />
              <div className={cn(BLOCK, 'h-3.5 w-48')} />
            </div>
          </div>
          {/* Its chips: the nonprofit, the reviews, the date. */}
          <div className="mt-[18px] flex gap-1.5">
            <div className={cn(BLOCK, 'h-[23px] w-36')} />
            <div className={cn(BLOCK, 'h-[23px] w-20')} />
            <div className={cn(BLOCK, 'h-[23px] w-24')} />
          </div>
        </div>
        {/* The tabs' rule. */}
        <div className="-mx-4 mt-5 h-12 border-b border-gray-200 tablet:mx-0 tablet:mt-0 tablet:h-[54px]" />
        {/* The text: the first section's heading, then its paragraphs. */}
        <div className={cn(BLOCK, 'mt-9 h-6 w-40')} />
        <div className="mt-5 space-y-3">
          {['w-full', 'w-full', 'w-11/12', 'w-full', 'w-4/5', 'w-full', 'w-full', 'w-2/3'].map(
            (width, index) => (
              <div key={index} className={cn(BLOCK, 'h-4', width)} />
            )
          )}
        </div>
        <div className={cn(BLOCK, 'mt-8 h-[420px]')} />
      </div>
      {/* Phones and tablets: the funding bar, where the sidebar is hidden. */}
      <StickyActionBar besideSidebar>
        <div className="w-full animate-pulse">
          <div className="flex h-7 items-center gap-2.5">
            <div className="h-5 w-5 shrink-0 rounded-full bg-gray-100" />
            <div className={cn(BLOCK, 'h-4 w-32')} />
            <div className="h-1 flex-1 rounded-full bg-gray-100" />
          </div>
          <div className="mt-2.5 flex gap-2">
            <div className="h-11 flex-1 rounded-lg bg-primary-50" />
            <div className="h-11 flex-1 rounded-lg bg-gray-100" />
          </div>
        </div>
      </StickyActionBar>
    </PageLayout>
  );
}
