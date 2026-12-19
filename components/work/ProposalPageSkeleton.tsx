import { PageLayout } from '@/app/layouts/PageLayout';
import { StickyActionBar } from '@/components/ui/StickyActionBar';
import { cn } from '@/utils/styles';

const BAR = 'rounded bg-gray-200';

/** Phones: the cover image edge to edge, the title on its navy band, then the RFP line. */
function PhoneHeaderSkeleton() {
  return (
    <div className="-mx-4 -mt-4 tablet:hidden">
      <div className="h-[200px] bg-gray-100" />
      <div className="space-y-2 bg-navy px-4 pb-3.5 pt-3">
        <div className="h-7 w-full rounded-md bg-white/15" />
        <div className="h-7 w-2/3 rounded-md bg-white/15" />
      </div>
      <div className="px-4 pt-3">
        <div className={cn(BAR, 'h-4 w-56')} />
      </div>
    </div>
  );
}

/** Wider: the RFP line with Share and ⋯ beside it, over the full-width title. */
function DesktopHeaderSkeleton() {
  return (
    <div className="hidden tablet:block">
      <div className="mb-2.5 flex h-5 items-center gap-3">
        <div className={cn(BAR, 'h-4 w-72')} />
        <div className="ml-auto flex gap-3">
          <div className="h-5 w-5 rounded bg-gray-200" />
          <div className="h-5 w-5 rounded bg-gray-200" />
        </div>
      </div>
      <div className="space-y-2.5">
        <div className="h-8 w-full rounded-md bg-gray-200 sm:h-9" />
        <div className="h-8 w-3/5 rounded-md bg-gray-200 sm:h-9" />
      </div>
    </div>
  );
}

/** The byline: a face and two lines, over a row of chips. */
function BylineSkeleton() {
  return (
    <div className="mt-4">
      <div className="flex items-center gap-3">
        <div className="h-10 w-10 shrink-0 rounded-full bg-gray-200" />
        <div className="space-y-1.5">
          <div className={cn(BAR, 'h-4 w-36')} />
          <div className="h-3 w-56 rounded bg-gray-100" />
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {['w-24', 'w-28', 'w-12'].map((width) => (
          <div key={width} className={cn('h-6 rounded-md bg-gray-100', width)} />
        ))}
      </div>
    </div>
  );
}

/** Proposal · Discussion · Updates, as tall as the real tabs (48px on phones, 54px from tablet). */
function TabsSkeleton() {
  return (
    <div className="-mx-4 mt-5 flex h-12 items-stretch gap-6 border-b border-gray-200 px-4 tablet:!mx-0 tablet:!h-[54px] tablet:!px-0">
      <div className="flex items-center border-b-2 border-gray-300">
        <div className={cn(BAR, 'h-4 w-16')} />
      </div>
      <div className="flex items-center gap-2">
        <div className={cn(BAR, 'h-4 w-20')} />
        <div className="flex -space-x-1.5">
          <div className="h-5 w-5 rounded-full bg-gray-200 ring-2 ring-white" />
          <div className="h-5 w-5 rounded-full bg-gray-200 ring-2 ring-white" />
        </div>
      </div>
      <div className="flex items-center">
        <div className={cn(BAR, 'h-4 w-16')} />
      </div>
    </div>
  );
}

/** The Insights box: its label, a few lines of summary, and the Runs/Tests facts. */
function InsightsSkeleton() {
  return (
    <div className="mt-5 rounded-xl border border-gray-200 bg-gray-50 px-4 py-4 sm:px-5">
      <div className="flex items-center">
        <div className={cn(BAR, 'h-3.5 w-20')} />
        <div className={cn(BAR, 'ml-auto h-3.5 w-20')} />
      </div>
      <div className="mt-3 space-y-2">
        <div className={cn(BAR, 'h-3.5 w-full')} />
        <div className={cn(BAR, 'h-3.5 w-full')} />
        <div className={cn(BAR, 'h-3.5 w-4/5')} />
      </div>
      <div className="mt-4 space-y-2 border-t border-gray-200 pt-3.5">
        {['w-32', 'w-44'].map((width) => (
          <div key={width} className="flex gap-3">
            <div className="h-3.5 w-14 rounded bg-gray-100" />
            <div className={cn(BAR, 'h-3.5', width)} />
          </div>
        ))}
      </div>
    </div>
  );
}

/** A section of the text: its heading and a paragraph. */
function TextSkeleton() {
  return (
    <div className="min-w-0 space-y-6 py-5">
      {[0, 1].map((section) => (
        <div key={section}>
          <div className={cn(BAR, 'h-6 w-48')} />
          <div className="mt-4 space-y-3">
            {['w-full', 'w-full', 'w-11/12', 'w-full', 'w-3/4'].map((width, i) => (
              <div key={i} className={cn(BAR, 'h-3.5', width)} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

/** From 1280px up, the left column: the cover image over Contents. */
function OutlineSkeleton() {
  return (
    <div className="hidden pt-4 xl:block">
      <div className="h-[110px] rounded-md bg-gray-100" />
      <div className="mt-6 space-y-3 px-2.5">
        <div className={cn(BAR, 'h-3.5 w-20')} />
        {['w-36', 'w-24', 'w-32', 'w-20', 'w-28'].map((width) => (
          <div key={width} className={cn('h-3 rounded bg-gray-100', width)} />
        ))}
      </div>
    </div>
  );
}

/** The light funding card: the stage rail, the amount and its bar, then Fund and Review. */
function FundingCardSkeleton() {
  return (
    <div className="rounded-xl bg-gradient-to-b from-primary-50 to-white p-4 ring-1 ring-inset ring-primary-100">
      <div className="flex gap-1">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-1 flex-1 rounded-full bg-primary-100" />
        ))}
      </div>
      <div className="mt-1.5 flex justify-between">
        {['w-10', 'w-10', 'w-14', 'w-10'].map((width, i) => (
          <div key={i} className={cn('h-2.5 rounded bg-primary-100/70', width)} />
        ))}
      </div>
      <div className="mt-4 h-7 w-40 rounded-md bg-primary-100" />
      <div className="mt-3 h-2 w-full rounded-full bg-primary-100" />
      <div className="mt-2.5 flex items-center justify-between">
        <div className="h-3.5 w-24 rounded bg-primary-100/70" />
        <div className="h-3.5 w-14 rounded bg-primary-100/70" />
      </div>
      <div className="mt-4 space-y-2">
        <div className="h-10 w-full rounded-lg bg-primary-100" />
        <div className="h-10 w-full rounded-lg border border-gray-200 bg-white" />
      </div>
    </div>
  );
}

/** The Activity card: its filters and a few rows of a face and a line. */
function ActivityCardSkeleton() {
  return (
    <div className="flex min-h-[360px] flex-1 flex-col overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
      <div className="px-4 pb-2.5 pt-3.5">
        <div className={cn(BAR, 'h-4 w-16')} />
      </div>
      <div className="flex gap-1 px-4 pb-3">
        {['w-10', 'w-16', 'w-16', 'w-[72px]'].map((width) => (
          <div key={width} className={cn('h-7 rounded-full bg-gray-100', width)} />
        ))}
      </div>
      <div className="space-y-4 border-t border-gray-200 px-4 pt-4">
        {['w-40', 'w-48', 'w-36', 'w-44', 'w-32', 'w-40'].map((width, i) => (
          <div key={i} className="flex items-center gap-2.5">
            <div className="h-7 w-7 shrink-0 rounded-full bg-gray-200" />
            <div className={cn('h-3.5 rounded bg-gray-100', width)} />
            <div className="ml-auto h-3 w-6 rounded bg-gray-100" />
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * A proposal page while it loads, laid out as the page itself: the title and
 * byline at the top of the reading column, the tabs, Insights, and the text
 * with the cover image and Contents beside it; from 1024px up, the funding
 * card over the Activity card; below that, the bottom bar with Fund and
 * Review. Each part holds the real one's place, so little moves on arrival.
 */
export function ProposalPageSkeleton() {
  return (
    <PageLayout
      contentWidth="document"
      rightSidebarBare
      rightSidebar={
        <div className="flex h-full animate-pulse flex-col gap-3 pb-4">
          <FundingCardSkeleton />
          <ActivityCardSkeleton />
        </div>
      }
    >
      <div className="animate-pulse">
        <PhoneHeaderSkeleton />
        <DesktopHeaderSkeleton />
        <BylineSkeleton />
        <TabsSkeleton />
        <InsightsSkeleton />
        <div className="xl:grid xl:grid-cols-[184px_minmax(0,1fr)] xl:gap-8">
          <OutlineSkeleton />
          <TextSkeleton />
        </div>
      </div>
      <StickyActionBar besideSidebar>
        <div className="w-full animate-pulse">
          <div className="flex items-center gap-2">
            <div className="h-5 w-5 rounded-full bg-gray-200" />
            <div className={cn(BAR, 'h-3.5 w-24')} />
            <div className="h-1.5 flex-1 rounded-full bg-gray-200" />
          </div>
          <div className="mt-2.5 flex gap-2">
            <div className="h-11 flex-1 rounded-lg bg-gray-200" />
            <div className="h-11 flex-1 rounded-lg border border-gray-200 bg-white" />
          </div>
        </div>
      </StickyActionBar>
    </PageLayout>
  );
}
