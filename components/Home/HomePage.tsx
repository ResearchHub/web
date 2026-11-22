import { PageLayout } from '@/app/layouts/PageLayout';
import { HomeActivity } from './HomeActivity';
import { HomeHowItWorks } from './HomeHowItWorks';
import { HomePrompt } from './HomePrompt';
import { OpenFundingGrid } from './OpenFundingGrid';

/**
 * The public homepage: a question box that turns what a visitor wants
 * answered into a funding opportunity, how that works, then the
 * opportunities already open, with recent activity in a quiet column
 * beside them (above them on smaller screens).
 */
export function HomePage() {
  return (
    <PageLayout rightSidebar={false} className="-mb-4">
      <section className="relative -mx-4 -mt-6 px-4 pb-7 pt-11 tablet:!-mx-8 tablet:!px-8 tablet:!pb-10 tablet:!pt-[72px]">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[420px] bg-[radial-gradient(60%_100%_at_50%_0%,theme(colors.primary.50)_0%,transparent_70%)]"
        />
        <HomePrompt />
        <HomeHowItWorks />
      </section>

      <section className="-mx-4 border-t border-gray-100 bg-gradient-to-b from-gray-50 to-white to-[320px] px-4 pb-14 pt-9 tablet:!-mx-8 tablet:!px-8 tablet:!pb-[72px] tablet:!pt-14">
        <div className="grid grid-cols-1 items-start wide:!grid-cols-[minmax(0,1fr)_280px] wide:!gap-14">
          <div className="min-w-0 wide:!order-none">
            <OpenFundingGrid />
          </div>
          <div className="-order-1 wide:!order-none">
            <HomeActivity />
          </div>
        </div>
      </section>
    </PageLayout>
  );
}
