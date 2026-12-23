import { cn } from '@/utils/styles';

/** A flashing blue dot: the AI is reading the proposal, for the first time or again. */
export function CheckingDot({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-block h-2 w-2 shrink-0 animate-pulse rounded-full bg-primary-500 motion-reduce:animate-none',
        className
      )}
    />
  );
}
