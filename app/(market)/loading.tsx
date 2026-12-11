import { CardGridSkeleton } from '@/components/Home/OpenFundingCard';

/** A list's heading and its first cards, while /fund or /proposals loads. */
export default function MarketLoading() {
  return (
    <div aria-busy>
      <div className="mb-6 border-b border-gray-900 pb-4">
        <div className="h-9 w-48 animate-pulse rounded-md bg-gray-200" />
      </div>
      <CardGridSkeleton />
    </div>
  );
}
