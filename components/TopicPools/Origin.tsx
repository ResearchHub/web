import type { ReactNode } from 'react';
import Link from 'next/link';
import { Sparkles } from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import type { PoolPerson, PoolQuestion } from '@/types/topicPool';
import { Faces } from './Backers';
import { plural, questionHref } from './format';
import { ApprovedBy } from './Verdict';

function Step({ href, children }: { readonly href: string; readonly children: ReactNode }) {
  return (
    <li className="relative pb-5 last:pb-0 [&:not(:last-child)]:before:absolute [&:not(:last-child)]:before:bottom-0 [&:not(:last-child)]:before:left-[13px] [&:not(:last-child)]:before:top-8 [&:not(:last-child)]:before:w-0.5 [&:not(:last-child)]:before:bg-gray-200">
      <Link
        href={href}
        className="flex min-h-7 items-center gap-3 text-[16px] leading-6 text-navy hover:underline"
      >
        {children}
      </Link>
    </li>
  );
}

const Face = ({ person }: { readonly person: PoolPerson }) => (
  <Avatar src={person.profileImage} alt={person.fullName} size={28} disableTooltip />
);

/** How a proposal came to be: each thing that led to it, linked to where it happened. */
export function Origin({
  question,
  author,
}: {
  readonly question: PoolQuestion;
  readonly author: PoolPerson;
}) {
  const { signal, createdBy, backers, review } = question;
  const at = (stop: string) => `${questionHref(question)}#${stop}`;
  return (
    <section className="rounded-3xl bg-gray-50 p-6 tablet:!p-8">
      <h2 className="text-[20px] font-semibold leading-7 tracking-[-0.02em] text-navy">
        How this came to be
      </h2>
      <ol className="mt-5">
        {signal && (
          <Step href={at('asked')}>
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-navy text-white">
              <Sparkles className="h-3.5 w-3.5" aria-hidden />
            </span>
            The claim was going round
          </Step>
        )}
        {createdBy && (
          <Step href={at('asked')}>
            <Face person={createdBy} />
            {createdBy.fullName} asked the question
          </Step>
        )}
        {backers.count > 0 && (
          <Step href={at('backers')}>
            <Faces people={backers.people} count={backers.count} max={2} />
            {plural(backers.count, 'person', 'people')} backed it
          </Step>
        )}
        {review?.verdict === 'APPROVED' && (
          <Step href={at('review')}>
            <ApprovedBy review={review} />
          </Step>
        )}
        <li className="flex items-center gap-3 text-[16px] font-semibold leading-6 text-navy">
          <Face person={author} />
          {author.fullName} proposed this study
        </li>
      </ol>
    </section>
  );
}
