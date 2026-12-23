import Link from 'next/link';
import { buttonVariants } from '@/components/ui/Button';

/** Grey blocks in the page's shape while its data loads. */
export function PoolLoading() {
  return (
    <div aria-busy className="animate-pulse space-y-6 py-8">
      <span className="sr-only">Loading</span>
      <div className="h-14 w-2/3 rounded-xl bg-gray-100" />
      <div className="h-6 w-1/2 rounded-lg bg-gray-100" />
      <div className="grid gap-6 pt-8 tablet:grid-cols-3">
        {[0, 1, 2].map((index) => (
          <div key={index} className="aspect-[4/3] rounded-2xl bg-gray-100" />
        ))}
      </div>
    </div>
  );
}

export function PoolMissing({ what }: { readonly what: 'pool' | 'question' | 'proposal' }) {
  return (
    <div className="flex flex-col items-center gap-5 py-24 text-center">
      <p className="text-[20px] font-semibold text-navy">We couldn’t find this {what}.</p>
      <Link href="/pools" className={buttonVariants({ variant: 'outlined' })}>
        See all funding pools
      </Link>
    </div>
  );
}
