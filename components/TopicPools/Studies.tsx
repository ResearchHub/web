import { Avatar } from '@/components/ui/Avatar';
import type { QuestionStudy } from '@/types/topicPool';
import { cn } from '@/utils/styles';
import { formatDay, formatUsd, plural } from './format';
import { DISPLAY } from './look';

/** One study: who runs it, and its money going out milestone by milestone. */
export function StudyCard({ study }: { readonly study: QuestionStudy }) {
  const { author, title, priceUsd, months, payments } = study;
  return (
    <li className="rounded-2xl border border-gray-300 p-5 tablet:!p-6">
      <div className="flex items-center gap-3">
        <Avatar src={author.profileImage} alt={author.fullName} size={40} disableTooltip />
        <p className="min-w-0 flex-1 text-[15px] leading-5 text-gray-700">
          <b className="block text-[16px] font-semibold text-navy">{author.fullName}</b>
          {author.headline}
        </p>
        <p className="text-right text-[15px] leading-5 text-gray-700">
          <b className="block text-[18px] font-semibold tabular-nums text-navy">
            {formatUsd(priceUsd)}
          </b>
          {plural(months, 'month')}
        </p>
      </div>
      <h3 className="mt-4 text-[19px] font-semibold leading-[26px] tracking-[-0.015em] text-navy">
        {title}
      </h3>
      <ol aria-label="Payments" className="mt-4 grid grid-cols-3 gap-1.5">
        {payments.map(({ milestone, usd, paidOn }) => (
          <li key={milestone} className="text-[14px] leading-5 text-gray-700 tablet:!text-[15px]">
            <span
              aria-hidden
              className={cn(
                'mb-2 block h-2.5 rounded-full',
                paidOn ? 'bg-emerald-600' : 'bg-gray-200'
              )}
            />
            <b className="block font-semibold text-navy">{milestone}</b>
            {formatUsd(usd)}
            <span className={cn('block', paidOn && 'font-semibold text-emerald-700')}>
              {paidOn ? `Paid ${formatDay(paidOn)}` : 'Not yet'}
            </span>
          </li>
        ))}
      </ol>
    </li>
  );
}

/** What one study found. Two studies of the same question can disagree. */
export function ResultCard({ study }: { readonly study: QuestionStudy }) {
  if (!study.result) return null;
  return (
    <li className="rounded-2xl bg-navy p-5 text-white tablet:!p-7">
      <p className={cn(DISPLAY, 'text-[34px] leading-10')}>
        {study.result.answer === 'YES' ? 'Yes' : 'No'}
      </p>
      <p className="mt-1 text-[16px] font-semibold leading-6">{study.title}</p>
      <p className="text-[15px] leading-6 text-primary-100">{study.author.fullName}</p>
      <p className="mt-3 text-[17px] leading-7">{study.result.summary}</p>
    </li>
  );
}
