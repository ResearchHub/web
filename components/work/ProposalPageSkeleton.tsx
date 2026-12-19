import { PageLayout } from '@/app/layouts/PageLayout';
import { StickyActionBar } from '@/components/ui/StickyActionBar';
import { cn } from '@/utils/styles';

const BLOCK = 'rounded-lg bg-gray-100';

/**
 * A proposal page while it loads, its parts where the page will put them: the
 * RFP line and the title, the byline and its chips, the tabs' rule and the
 * text; from 1024px up, the funding card over the activity list. Phones have
 * the cover image and the title's navy band at the top, edge to edge, and the
 * funding bar at the bottom.
 */
export function ProposalPageSkeleton() {
  return (
    <PageLayout
      contentWidth="document"
      rightSidebarBare
      rightSidebar={
        <div className="flex h-full animate-pulse flex-col pb-4">
          {/* Level with the top of the title, as the funding card is. */}
          <div className="h-[225px] shrink-0 rounded-lg bg-primary-50" style={{ marginTop: 22 }} />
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
        {/* The RFP line. */}
        <div className={cn(BLOCK, 'mt-3 h-4 w-56 tablet:mt-0 tablet:h-5 tablet:w-72')} />
        {/* Wider: the title, three lines at 40px. */}
        <div className={cn(BLOCK, 'mt-2.5 hidden h-[132px] tablet:block')} />
        {/* The byline: a face, the name and the headline. */}
        <div className="mt-5 flex items-center gap-3 tablet:mt-4">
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
        {/* The tabs' rule. */}
        <div className="-mx-4 mt-5 h-12 border-b border-gray-200 tablet:mx-0 tablet:h-[54px]" />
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
