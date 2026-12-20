import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { DafGrid } from './DafGrid';

/** The first screen: what the page is for, where to start, and the DAFs a gift can come from. */
export function GiveHero() {
  return (
    <section className="grid items-center gap-10 lg:!grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:!gap-14">
      <div className="flex flex-col gap-5">
        <h1 className="text-[44px] font-bold leading-[0.98] tracking-[-0.045em] text-navy tablet:!text-[64px]">
          Fund the science
          <br />
          you care about.
        </h1>
        <p className="max-w-[470px] text-lg leading-relaxed text-gray-600 tablet:!text-[19px]">
          Support scientists working on the questions that matter to you. Give from your
          donor-advised fund, by card or by wire, and get updates as the work moves forward.
        </p>
        <div className="mt-1 flex flex-wrap gap-3">
          <Link
            href="/fund"
            className="flex h-[52px] items-center gap-7 bg-primary-500 px-5 text-[17px] font-semibold text-white transition-colors hover:bg-primary-600"
          >
            Find research to fund
            <ArrowRight className="h-5 w-5" aria-hidden="true" />
          </Link>
          <a
            href="#call"
            className="flex h-[52px] items-center border-[1.5px] border-navy px-5 text-[17px] font-semibold text-navy transition-colors hover:bg-gray-50"
          >
            Book a call
          </a>
        </div>
      </div>
      <DafGrid />
    </section>
  );
}
