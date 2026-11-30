import type { ReactNode } from 'react';
import { cn } from '@/utils/styles';

/** The page's column. */
export function Wrap({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn('mx-auto w-full max-w-[1200px] px-5 tablet:px-10 content-lg:px-12', className)}
    >
      {children}
    </div>
  );
}

/** A section's headline, and its only title. */
export function SectionHead({
  id,
  children,
  className,
}: {
  id: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <h2
      id={id}
      className={cn(
        'k-reveal k-serif max-w-[15em] text-[clamp(38px,5vw,72px)] leading-[0.98]',
        className
      )}
    >
      {children}
    </h2>
  );
}

/** The paragraph under a section's headline. */
export function Lead({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p className={cn('k-reveal k-prose mt-6 max-w-[36em] tablet:text-[18px]', className)}>
      {children}
    </p>
  );
}

/** A section of the page. */
export function Section({
  id,
  labelledBy,
  children,
  className,
}: {
  id?: string;
  labelledBy: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      id={id}
      aria-labelledby={labelledBy}
      className={cn('scroll-mt-10 py-16 tablet:py-28', className)}
    >
      <Wrap>{children}</Wrap>
    </section>
  );
}
