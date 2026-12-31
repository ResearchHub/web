import { Info } from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import type { PoolPerson } from '@/types/topicPool';
import { cn } from '@/utils/styles';
import { Explainer } from './Explainer';
import { formatUsd, plural } from './format';
import { DISPLAY } from './look';

/** $100 each way. The pool adds the square of the sum of the square roots, less the pledges. */
const CASES = [1, 4, 10].map((people) => {
  const each = 100 / people;
  return { people, each, adds: Math.round((people * Math.sqrt(each)) ** 2 - 100) };
});
const TALLEST = CASES[CASES.length - 1].adds;

/** Why the number of people matters more than the money, in three bars. */
function MorePeople({ faces }: { readonly faces: readonly PoolPerson[] }) {
  return (
    <div className="text-navy">
      <p className="text-[17px] leading-7">
        Say three questions each raise $100, and the pool has $1,200 to share. Most of it goes to
        the question with the most people behind it.
      </p>
      <ol className="mt-6 grid flex-1 grid-cols-3 gap-3 tablet:!gap-5">
        {CASES.map(({ people, each, adds }) => (
          <li key={people} className="flex min-h-[290px] flex-col">
            <div className="flex flex-1 flex-col justify-end">
              <p className="text-center text-[15px] font-medium leading-5">
                Pool adds
                <b className={cn(DISPLAY, 'block text-[26px] leading-8 tabular-nums')}>
                  {formatUsd(adds)}
                </b>
              </p>
              <span
                aria-hidden
                className="mt-2 block min-h-1 rounded-t-xl bg-primary-500"
                style={{ height: (adds / TALLEST) * 130 }}
              />
            </div>
            <div
              aria-hidden
              className="flex h-[92px] flex-wrap content-center justify-center gap-1 border-t-2 border-gray-300 pt-2"
            >
              {faces.slice(0, people).map((person, index) => (
                <Avatar
                  key={index}
                  src={person.profileImage}
                  alt={person.fullName}
                  size={people > 4 ? 20 : 28}
                  disableTooltip
                />
              ))}
            </div>
            <p className="text-center text-[15px] font-medium leading-5">
              {plural(people, 'person', 'people')}
              <br />
              {formatUsd(each)}
              {people > 1 && ' each'}
            </p>
          </li>
        ))}
      </ol>
      <p className="mt-6 text-[17px] leading-7">So one big giver can’t steer the pot alone.</p>
      <div className="mt-6 border-t border-gray-200 pt-5">
        <h3 className="text-[17px] font-semibold leading-6">The formula</h3>
        <p className="mt-1.5 text-[16px] leading-6 text-gray-700">
          It’s called quadratic funding. Add up the square roots of what each person gave, square
          that, then take away what they gave.
        </p>
        <p className="mt-3 overflow-x-auto whitespace-nowrap font-mono text-[15px] leading-7 text-navy tablet:!text-[17px]">
          (√a + √b + √c + …)² − (a + b + c + …)
        </p>
        <dl className="mt-3 space-y-1 text-[15px] leading-6 text-gray-700">
          {CASES.map(({ people, each, adds }) => (
            <div key={people} className="flex flex-wrap justify-between gap-x-4">
              <dt>
                {plural(people, 'person', 'people')}, {formatUsd(each)}
                {people > 1 && ' each'}
              </dt>
              <dd className="font-mono tabular-nums text-navy">
                ({people} × √{each})² − 100 = {adds}
              </dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 text-[16px] leading-6 text-gray-700">
          The pool is split in proportion to these numbers, so it never pays out more than it has.
          Two limits keep it fair: only so much of what one person gives counts, and one question
          can take only so much of a round.
        </p>
      </div>
    </div>
  );
}

/** Opens the example. It sits wherever a pool's share is shown, for anyone who wonders. */
export function WhyMorePeople({
  faces,
  className,
}: {
  readonly faces: readonly PoolPerson[];
  readonly className?: string;
}) {
  return (
    <Explainer
      title="More people beats more money"
      label={
        <>
          <Info className="h-[18px] w-[18px] shrink-0" aria-hidden />
          Why do more backers get more?
        </>
      }
      className={cn(
        'inline-flex min-h-11 items-center gap-2 text-left text-[16px] font-semibold hover:underline',
        className
      )}
    >
      <MorePeople faces={faces} />
    </Explainer>
  );
}
