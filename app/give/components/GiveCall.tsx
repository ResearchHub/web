import { ArrowRight } from 'lucide-react';
import { CONCIERGE } from '@/constants/concierge';

/** A call with our chief of staff, for larger gifts or help choosing what to fund. */
export function GiveCall() {
  return (
    <section
      id="call"
      aria-labelledby="give-call-title"
      className="flex scroll-mt-24 flex-col gap-6 bg-primary-500 p-7 text-white tablet:!flex-row tablet:!items-center tablet:!gap-8 tablet:!p-9"
    >
      <img
        src={CONCIERGE.avatarUrl}
        alt={CONCIERGE.name}
        className="h-[88px] w-[88px] shrink-0 object-cover"
      />
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <h2
          id="give-call-title"
          className="text-[26px] font-bold tracking-[-0.03em] tablet:!text-[30px]"
        >
          Talk it through with our {CONCIERGE.title.toLowerCase()}
        </h2>
        <p className="text-base leading-relaxed text-primary-50">
          Planning a larger gift, or not sure where to start? We&apos;ll help you choose.
        </p>
      </div>
      <a
        href={CONCIERGE.bookingUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="flex h-[52px] shrink-0 items-center justify-between gap-6 bg-white px-5 text-[17px] font-semibold text-primary-700 transition-colors hover:bg-primary-50 tablet:!w-[260px]"
      >
        Book a 15-min call
        <ArrowRight className="h-5 w-5" aria-hidden="true" />
      </a>
    </section>
  );
}
