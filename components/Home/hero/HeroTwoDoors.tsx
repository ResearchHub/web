import Link from 'next/link';
import { ArrowDown } from 'lucide-react';
import { buttonVariants } from '@/components/ui/Button';
import { cn } from '@/utils/styles';
import { HomePromptLine } from '../HomePromptLine';
import { HomeTaxNote } from '../HomePromptBox';
import { usd } from '../OpenFundingCard';
import type { OpenFunding } from '../useOpenFunding';
import { AUDIENCES, AudienceTile, Faces, HERO_LEDE, HERO_TITLE } from './heroParts';
import { openFundingTotals } from './openFundingTotals';

const DOOR = 'flex min-w-0 flex-col rounded-2xl border border-gray-200 bg-white p-4 tablet:!p-5';

function DoorHeading({
  audience,
  title,
  text,
}: {
  readonly audience: (typeof AUDIENCES)[keyof typeof AUDIENCES];
  readonly title: string;
  readonly text: string;
}) {
  return (
    <div className="flex gap-3">
      <AudienceTile audience={audience} />
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
          For {audience.name.toLowerCase()}
        </p>
        <h2 className="mt-0.5 text-[17px] font-semibold leading-snug text-gray-900">{title}</h2>
        <p className="mt-0.5 text-[13.5px] text-gray-500">{text}</p>
      </div>
    </div>
  );
}

/**
 * Two doors: one line on what ResearchHub is, then a door for each side. The
 * funder's holds the prompt; the scientist's says what is open now and leads
 * to it.
 */
export function HeroTwoDoors({ openFunding }: { readonly openFunding: OpenFunding }) {
  const totals = openFundingTotals(openFunding.entries);
  return (
    <div>
      <h1 className={HERO_TITLE}>
        Where funders and scientists <em className="text-primary-600">meet.</em>
      </h1>
      <p className={HERO_LEDE}>Fund the questions you care about, or get funded to answer them.</p>

      <div className="mt-5 grid grid-cols-1 gap-4 tablet:!mt-6 tablet:!grid-cols-2 lg:!grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <section className={DOOR} aria-label="For funders">
          <DoorHeading
            audience={AUDIENCES.funders}
            title="Fund a question"
            text="Describe it in a sentence. We’ll draft the funding opportunity; you set the amount."
          />
          <div className="mt-auto pt-4">
            <HomePromptLine />
            <HomeTaxNote className="mt-2 block" />
          </div>
        </section>

        <section className={DOOR} aria-label="For scientists">
          <DoorHeading
            audience={AUDIENCES.scientists}
            title="Get funded"
            text="Send a proposal to an open funding opportunity."
          />
          <div className="mt-auto flex flex-wrap items-end justify-between gap-3 pt-4">
            <div className="min-w-0">
              {openFunding.isLoading ? (
                <div className="h-[46px] w-40 animate-pulse rounded-md bg-gray-100" />
              ) : (
                totals.rfps > 0 && (
                  <>
                    <p className="text-[24px] font-semibold leading-none tracking-tight text-gray-900">
                      {usd(totals.usd)}
                    </p>
                    <div className="mt-1.5 flex items-center gap-1.5 text-[13px] text-gray-500">
                      {totals.applicantFaces.length > 0 && <Faces faces={totals.applicantFaces} />}
                      open across {totals.rfps} RFPs
                    </div>
                  </>
                )
              )}
            </div>
            <Link
              href="#open"
              className={cn(
                buttonVariants({ variant: 'outlined', size: 'sm' }),
                'h-10 gap-1.5 rounded-xl px-4 text-[14.5px] font-semibold'
              )}
            >
              See what’s open
              <ArrowDown className="h-4 w-4" aria-hidden />
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
