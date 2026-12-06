import { Skeleton } from '@/components/ui/Skeleton';

/** Stands in for "Why they fit" while a person's reason is still being written. */
export function ReasonPlaceholder({ className }: { readonly className?: string }) {
  return (
    <div className={className}>
      <span className="sr-only">Writing why they fit…</span>
      <div aria-hidden="true" className="space-y-1.5">
        <Skeleton className="h-3.5 w-full" />
        <Skeleton className="h-3.5 w-3/5" />
      </div>
    </div>
  );
}
