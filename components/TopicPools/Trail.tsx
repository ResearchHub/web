import Link from 'next/link';
import { ChevronRight } from 'lucide-react';

export interface TrailStep {
  href: string;
  label: string;
}

/** What a page came from, one link per step up, ending in what the page itself is. */
export function Trail({
  steps,
  here,
}: {
  readonly steps: readonly TrailStep[];
  readonly here: string;
}) {
  return (
    <nav aria-label="Breadcrumb">
      <ol className="flex flex-wrap items-center gap-x-1.5 text-[16px] leading-6 text-navy">
        {steps.map(({ href, label }) => (
          <li key={href} className="flex min-w-0 max-w-full items-center gap-1.5">
            <Link
              href={href}
              title={label}
              className="block max-w-[300px] truncate py-2.5 font-semibold hover:underline"
            >
              {label}
            </Link>
            <ChevronRight className="h-4 w-4 shrink-0" aria-hidden />
          </li>
        ))}
        <li aria-current="page" className="py-2.5">
          {here}
        </li>
      </ol>
    </nav>
  );
}
