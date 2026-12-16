import { cn } from '@/utils/styles';

/** A pulsing dot: things are happening here now. */
export function LiveDot({ className }: { className?: string }) {
  return (
    <span aria-hidden className={cn('relative flex h-2.5 w-2.5 shrink-0', className)}>
      <span className="absolute inset-0 rounded-full bg-[var(--rt-live)] opacity-0 motion-safe:animate-ping motion-safe:opacity-60" />
      <span className="relative h-full w-full rounded-full bg-[var(--rt-live)]" />
    </span>
  );
}
