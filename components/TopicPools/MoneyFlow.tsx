import { Fragment } from 'react';
import { ArrowRight } from 'lucide-react';
import type { PoolQuestion } from '@/types/topicPool';
import { formatUsd, matchGain, potOf } from './format';
import { PotBar } from './PotBar';

export const EXAMPLE_USD = 10;

/** What $10 does, in three numbers worked out for a real question in the round. */
export function MoneyFlow({ question }: { readonly question: PoolQuestion }) {
  const gain = matchGain(question, EXAMPLE_USD);
  const steps = [
    {
      amount: formatUsd(EXAMPLE_USD),
      title: 'You back a question',
      text: 'All of it goes straight to that question.',
    },
    {
      amount: `+${formatUsd(gain)}`,
      title: 'The pool adds more',
      text: 'It follows the backers. One more person pulls in more.',
    },
    {
      amount: formatUsd(EXAMPLE_USD + gain),
      title: 'More for the study',
      text: `On top of the ${formatUsd(potOf(question))} it has already.`,
    },
  ];
  return (
    <section aria-label="Where your $10 goes" className="rounded-2xl bg-primary-50 p-5 tablet:!p-7">
      <h3 className="text-[16px] font-semibold text-primary-700">Where your $10 goes</h3>
      <ol className="mt-4 flex flex-col gap-4 tablet:!flex-row tablet:!gap-6">
        {steps.map((step, index) => (
          <Fragment key={step.title}>
            {index > 0 && (
              <li aria-hidden className="shrink-0 text-primary-500 tablet:!pt-1.5">
                <ArrowRight className="h-7 w-7 rotate-90 tablet:!rotate-0" />
              </li>
            )}
            <li className="min-w-0 tablet:!flex-1">
              <b className="block text-[32px] font-semibold leading-9 tracking-[-0.035em] text-navy tabular-nums">
                {step.amount}
              </b>
              <b className="mt-2.5 block text-[16px] font-semibold leading-6 text-navy">
                {step.title}
              </b>
              <span className="block text-[15px] leading-[22px] text-gray-700">{step.text}</span>
            </li>
          </Fragment>
        ))}
      </ol>
      <p className="mt-6 text-[15px] font-medium leading-[22px] text-navy">
        So far: {question.title}
      </p>
      <div className="mt-2">
        <PotBar question={question} />
      </div>
    </section>
  );
}
