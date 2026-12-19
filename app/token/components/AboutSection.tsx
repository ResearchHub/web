import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { AMOUNT } from '@/components/Home/OpenFundingCard';
import { Logo } from '@/components/ui/Logo';
import { cn } from '@/utils/styles';
import { ABOUT_ANCHOR, RECORD } from './content';
import { FOCUS, FRAME, SECTION_TITLE } from './parts';

/**
 * Who stands behind ResearchCoin, laid out as the RFP pages' About
 * ResearchHub: the logo and the name on the left, and on the right what
 * ResearchHub is, its record and a link to /about. A pale blue band sets it
 * apart from the sections around it.
 */
export function AboutSection() {
  return (
    <section
      id={ABOUT_ANCHOR}
      aria-labelledby="about-researchhub"
      className="scroll-mt-20 bg-primary-50 py-16 tablet:py-24"
    >
      <div className={cn(FRAME, 'grid gap-10 right-sidebar:grid-cols-12 right-sidebar:gap-16')}>
        <div className="right-sidebar:col-span-5">
          <Logo size={34} />
          <h2 id="about-researchhub" className={cn(SECTION_TITLE, 'mt-8')}>
            About ResearchHub
          </h2>
        </div>

        <div className="right-sidebar:col-span-7">
          <p className="max-w-[56ch] text-lg leading-snug text-gray-700">
            ResearchHub is an open science platform where researchers publish, peer review, fund and
            discuss scientific research. Its mission is to accelerate the pace of scientific
            research.
          </p>
          <p className="mt-4 max-w-[56ch] text-lg leading-snug text-gray-700">
            It is built for reproducible science: researchers register their study design before
            they start, locking in their methods, and publish openly, with no paywalls.
          </p>

          <dl className="mt-10 grid grid-cols-1 gap-8 border-t border-primary-200 pt-8 tablet:grid-cols-3 tablet:gap-6">
            {RECORD.map((item) => (
              <div key={item.label}>
                <dd
                  className={cn(
                    AMOUNT,
                    'text-[40px] font-semibold leading-none tracking-[-0.04em] tablet:text-[44px]'
                  )}
                >
                  {item.value}
                </dd>
                <dt className="mt-3 text-sm leading-snug text-gray-600">{item.label}</dt>
              </div>
            ))}
          </dl>

          <Link
            href="/about"
            className={cn(
              'mt-10 inline-flex items-center gap-2 rounded-sm text-sm font-semibold text-primary-600 transition-colors hover:text-navy',
              FOCUS
            )}
          >
            More about ResearchHub
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
      </div>
    </section>
  );
}
