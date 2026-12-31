'use client';

import { useState } from 'react';
import { Avatar } from '@/components/ui/Avatar';
import { AvatarStack } from '@/components/ui/AvatarStack';
import { usePoolBackers } from '@/hooks/useTopicPools';
import type { PoolBacker, PoolPerson, PoolQuestion } from '@/types/topicPool';
import { cn } from '@/utils/styles';
import { formatUsd, plural } from './format';
import { InfoTip, TipRow, TipTitle } from './InfoTip';

const LISTED = 5;

/** The viewer first, so they find themselves. */
const youFirst = (people: readonly PoolBacker[]) =>
  [...people].sort((a, b) => Number(b.isViewer) - Number(a.isViewer));

const toStackItem = (person: PoolPerson) => ({
  src: person.profileImage ?? '',
  alt: person.fullName,
});

/** A few overlapping faces, with no tooltip of their own. `more` adds "+N" for the rest. */
export function Faces({
  people,
  count,
  max = 4,
  size = 28,
  more = false,
  ringColorClass,
}: {
  readonly people: readonly PoolPerson[];
  readonly count: number;
  readonly max?: number;
  readonly size?: number;
  readonly more?: boolean;
  readonly ringColorClass?: string;
}) {
  return (
    <AvatarStack
      items={people.map(toStackItem)}
      size={size}
      maxItems={max}
      totalItemsCount={count}
      ringColorClass={ringColorClass}
      showExtraCount={more}
      showLabel={false}
      disableTooltip
    />
  );
}

/** Who backed a question and with how much, for the inside of a tooltip. */
export function BackerList({ question }: { readonly question: PoolQuestion }) {
  const { people, count } = question.backers;
  const listed = youFirst(people).slice(0, LISTED);
  const rest = count - listed.length;
  return (
    <ul className="mt-2.5 space-y-1.5">
      {listed.map((person) => (
        <TipRow
          key={person.id}
          face={<Avatar src={person.profileImage} alt={person.fullName} size="xs" disableTooltip />}
          name={person.fullName}
          figure={formatUsd(person.pledgedUsd)}
        />
      ))}
      {rest > 0 && <li className="pt-0.5">and {plural(rest, 'other')}</li>}
    </ul>
  );
}

const SHOWN = 6;

/** Everyone who backed a question, by name. The rest load when asked for. */
export function BackerNames({ question }: { readonly question: PoolQuestion }) {
  const [all, setAll] = useState(false);
  const { people, count } = question.backers;
  const { backers, failed } = usePoolBackers(question.slug, all);
  const shown = youFirst(backers ?? people.slice(0, SHOWN));
  return (
    <>
      <ul className="grid grid-cols-2 gap-x-4 gap-y-3 tablet:!grid-cols-3">
        {shown.map((person) => (
          <li key={person.id} className="flex min-w-0 items-center gap-2.5">
            <Avatar src={person.profileImage} alt={person.fullName} size={36} disableTooltip />
            <span className="min-w-0 text-[15px] leading-5 text-gray-700">
              <b className="block truncate font-semibold text-navy">{person.fullName}</b>
              {formatUsd(person.pledgedUsd)}
            </span>
          </li>
        ))}
      </ul>
      {count > SHOWN && !backers && (
        <button
          type="button"
          onClick={() => setAll(true)}
          disabled={all && !failed}
          className="mt-2 inline-flex min-h-11 items-center text-[16px] font-semibold text-primary-700 hover:underline"
        >
          {all && !failed ? 'Loading…' : `See all ${count} backers`}
        </button>
      )}
      {failed && (
        <p role="alert" className="text-[15px] leading-6 text-gray-700">
          We couldn’t load everyone. Please reload the page.
        </p>
      )}
    </>
  );
}

/**
 * The faces behind a question, and with `counted` how many there are. Hover or
 * tap for names and amounts.
 */
export function BackerStack({
  question,
  max,
  size,
  counted = false,
  ringColorClass,
}: {
  readonly question: PoolQuestion;
  readonly counted?: boolean;
  readonly max?: number;
  readonly size?: number;
  readonly ringColorClass?: string;
}) {
  const { people, count } = question.backers;
  if (count === 0) return null;
  return (
    <InfoTip
      content={
        <>
          <TipTitle figure={formatUsd(question.pledgedUsd)}>{plural(count, 'backer')}</TipTitle>
          <BackerList question={question} />
        </>
      }
    >
      <button
        type="button"
        aria-label={`${plural(count, 'backer')} put in ${formatUsd(question.pledgedUsd)}`}
        className="flex items-center gap-2 rounded-full"
      >
        <Faces
          people={youFirst(people)}
          count={count}
          max={max}
          size={size}
          ringColorClass={ringColorClass}
        />
        {counted && plural(count, 'backer')}
      </button>
    </InfoTip>
  );
}

/**
 * One seat for each backer a question needs. People take them as they pledge;
 * hover or tap a seat for who it is. `onDark` for a blue or navy panel.
 */
export function BackerSeats({
  people,
  count,
  needed,
  onDark = false,
  className,
}: PoolQuestion['backers'] & {
  readonly onDark?: boolean;
  readonly className?: string;
}) {
  const left = Math.max(0, needed - count);
  // More people than seats: the last seat counts the ones without one.
  const over = count - needed;
  return (
    <div
      role="group"
      aria-label={`${count} of ${needed} backers`}
      className={cn('flex gap-1 tablet:!gap-1.5', className)}
    >
      {Array.from({ length: needed }, (_, index) => {
        const person = people[index];
        const isOver = over > 0 && index === needed - 1;
        if (isOver || !person) {
          return (
            <InfoTip
              key={index}
              className="min-w-0 max-w-10 flex-1"
              content={
                isOver ? (
                  <TipTitle>{plural(over + 1, 'more backer')}</TipTitle>
                ) : (
                  <>
                    <TipTitle>Open spot</TipTitle>
                    <p className="mt-1">
                      {`${plural(left, 'more backer')} and a reviewer checks the question. Then it can get money from the pool.`}
                    </p>
                  </>
                )
              }
            >
              <span
                className={cn(
                  'flex aspect-square w-full items-center justify-center rounded-full text-[12px] font-semibold',
                  isOver
                    ? onDark
                      ? 'bg-white text-primary-700'
                      : 'bg-primary-100 text-primary-700'
                    : onDark
                      ? 'border-2 border-dashed border-white/60'
                      : 'border-2 border-dashed border-primary-300'
                )}
              >
                {isOver && `+${over + 1}`}
              </span>
            </InfoTip>
          );
        }
        return (
          <InfoTip
            key={index}
            className="min-w-0 max-w-10 flex-1"
            content={
              <ul>
                <TipRow
                  face={
                    <Avatar
                      src={person.profileImage}
                      alt={person.fullName}
                      size="sm"
                      disableTooltip
                    />
                  }
                  name={person.fullName}
                  figure={formatUsd(person.pledgedUsd)}
                />
              </ul>
            }
          >
            <Avatar
              src={person.profileImage}
              alt={person.fullName}
              disableTooltip
              className={cn(
                'aspect-square h-auto w-full',
                person.isViewer &&
                  (onDark ? 'ring-[3px] ring-white' : 'ring-[3px] ring-primary-500')
              )}
            />
          </InfoTip>
        );
      })}
    </div>
  );
}
