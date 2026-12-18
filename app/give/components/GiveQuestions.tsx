import { Plus } from 'lucide-react';
import { DAF_GRANT_PAYEE, PAYMENT_FEES } from '@/components/Funding/lib/constants';

const QUESTIONS = [
  {
    q: 'Is my gift tax-deductible?',
    a: `Gifts through ${DAF_GRANT_PAYEE.name} (DAF, wire, check) are charitable, and ${DAF_GRANT_PAYEE.name} sends the receipt. A DAF grant gets no second receipt, since you took the deduction when you funded the DAF. Card and ResearchCoin payments are not charitable gifts.`,
  },
  {
    q: 'Is ResearchHub a nonprofit?',
    a: `No. ResearchHub is a company. ${DAF_GRANT_PAYEE.name}, a 501(c)(3) (EIN ${DAF_GRANT_PAYEE.ein}), holds charitable gifts in the ResearchHub Charitable Fund.`,
  },
  {
    q: 'Which DAFs work?',
    a: `All of them. Any sponsor can grant to ${DAF_GRANT_PAYEE.name}, and an ${DAF_GRANT_PAYEE.name} fund can connect and give in one click.`,
  },
  {
    q: 'Are there fees?',
    a: `A ${PAYMENT_FEES.daf_grant}% platform fee is added on top of a DAF or wire gift, so the research gets the full amount you chose.`,
  },
  {
    q: 'How long does a DAF gift take?',
    a: 'Most sponsors send grants in 1–3 weeks. We email you when it lands and credit the research that day.',
  },
  {
    q: 'Can I give to a field instead of one study?',
    a: 'Yes. Book a call and we will find strong work in that field with you.',
  },
];

/**
 * Donors' questions, set as on the RFP pages: the heading on the left, one line per question
 * on the right, each opened for its answer.
 */
export function GiveQuestions() {
  return (
    <section
      aria-labelledby="give-questions-title"
      className="grid gap-8 lg:!grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:!gap-16"
    >
      <h2
        id="give-questions-title"
        className="text-[36px] font-bold leading-none tracking-[-0.03em] text-navy tablet:!text-[48px]"
      >
        FAQs
      </h2>
      <div>
        {QUESTIONS.map(({ q, a }) => (
          <details key={q} className="group border-b border-gray-200 first:border-t">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-lg leading-snug text-navy transition-colors hover:text-primary-600 [&::-webkit-details-marker]:hidden">
              {q}
              <Plus
                aria-hidden="true"
                className="h-5 w-5 shrink-0 text-gray-400 transition-transform group-open:rotate-45"
              />
            </summary>
            <p className="max-w-[42em] pb-6 pr-10 text-[15px] leading-relaxed text-gray-600">{a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
