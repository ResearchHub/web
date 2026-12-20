import { CardGridSkeleton } from '@/components/Home/OpenFundingCard';

/** The hero's two halves and the first cards, while /fund loads. */
export default function FundLoading() {
  return (
    <div aria-busy>
      <div className="grid gap-8 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)] lg:gap-10 wide:grid-cols-[minmax(0,410px)_minmax(0,1fr)] wide:gap-12">
        <div className="space-y-4">
          <div className="h-4 w-28 animate-pulse bg-gray-200" />
          <div className="h-24 w-full animate-pulse bg-gray-200" />
          <div className="h-16 w-4/5 animate-pulse bg-gray-100" />
        </div>
        <div className="h-[420px] animate-pulse bg-primary-100" />
      </div>
      <div className="mt-14">
        <CardGridSkeleton count={3} />
      </div>
    </div>
  );
}
