import { ArrowUp, Mic } from 'lucide-react';
import { cn } from '@/utils/styles';
import { EXAMPLE_PEOPLE, READ_FILTERS, SPOKEN_BRIEF, TYPED_FOLLOW_UP } from './landingData';
import { CHIP, RAISED_CARD } from './landingStyle';

const WORDS = SPOKEN_BRIEF.split(' ');

/** When each part of the example starts, in steps of the hero's clock. */
const AT = { typing: 64, sent: 108, read: 114, filters: 117, count: 138, people: 142 } as const;
const LISTENING_UNTIL = 58;
const FADE_OUT = 258;
/** The example starts over after this many steps. */
export const DEMO_STEPS = 268;
/** A step at which everything is showing, for a reader who asked for less motion. */
export const DEMO_DONE = 220;
export const DEMO_STEP_MS = 28;

const BARS = Array.from({ length: 18 }, (_, i) => i);

/** How tall bar `i` of the voice meter is at step `t`. */
const barHeight = (t: number, i: number) =>
  Math.round(
    4 + 18 * Math.abs(Math.sin(t * 0.55 + i * 1.3)) * (0.4 + 0.6 * Math.abs(Math.sin(t * 0.21 + i)))
  );

const BUBBLE =
  'max-w-[88%] self-end rounded-[14px] rounded-br-[4px] bg-gray-100 px-[13px] py-[9px] text-sm leading-[1.45] text-gray-900';
const FADE = 'transition-opacity duration-[160ms] ease-out';

/**
 * The example search playing through: a role said out loud, a typed
 * follow-up, the filters read from both, then the people. Everything is laid
 * out from the start and only its opacity changes, so the page never moves.
 */
export function HeroDemo({ step: t }: { readonly step: number }) {
  const shown = (from: number) => (t >= from && t <= FADE_OUT ? 'opacity-100' : 'opacity-0');
  const words = Math.min(WORDS.length, Math.floor(t / 3));
  const listening = t < LISTENING_UNTIL;
  const typed = TYPED_FOLLOW_UP.slice(0, Math.max(0, (t - AT.typing) * 2));
  const sent = t >= AT.sent;

  return (
    <div
      role="img"
      aria-label="Example: a role described by voice and a typed follow-up, the filters read from them, then the ranked scientists with the papers they matched on"
      className={cn(RAISED_CARD, 'flex w-full flex-col overflow-hidden text-left')}
    >
      <div aria-hidden="true">
        <div className="flex flex-col gap-2 px-4 pb-1.5 pt-4">
          <div className={cn(BUBBLE, FADE, 'flex gap-2', shown(3))}>
            <Mic className="mt-0.5 h-4 w-4 shrink-0 text-gray-600" />
            <span>
              {WORDS.slice(0, words).join(' ')}
              <span className="invisible"> {WORDS.slice(words).join(' ')}</span>
            </span>
          </div>
          <div className={cn(BUBBLE, FADE, shown(AT.sent))}>{TYPED_FOLLOW_UP}</div>
        </div>

        <div
          className={cn(
            'flex flex-wrap items-center gap-1.5 px-4 pb-3 pt-1.5',
            FADE,
            shown(AT.read)
          )}
        >
          <span className="mr-0.5 text-xs font-semibold text-gray-600">
            Here is how I read that.
          </span>
          {READ_FILTERS.map((filter, i) => (
            <span
              key={filter}
              className={cn(CHIP, FADE, 'bg-gray-900 text-white', shown(AT.filters + i * 5))}
            >
              {filter}
            </span>
          ))}
        </div>

        <div className="border-t border-gray-200">
          <p
            className={cn(
              'border-b border-gray-200 px-4 py-2.5 text-[13px] font-semibold text-gray-900',
              FADE,
              shown(AT.count)
            )}
          >
            25 scientists, best match first
          </p>
          {EXAMPLE_PEOPLE.map((person, i) => (
            <div
              key={person.name}
              className={cn(
                'flex gap-3 border-b border-gray-100 px-4 py-3.5',
                FADE,
                shown(AT.people + i * 9)
              )}
            >
              <span className="w-4 shrink-0 text-center text-sm font-semibold text-gray-600">
                {i + 1}
              </span>
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <p className="flex flex-wrap items-baseline gap-x-2">
                  <span className="text-sm font-semibold text-gray-900">{person.name}</span>
                  <span className="text-xs text-gray-600">
                    {person.years} years since first paper
                  </span>
                </p>
                <p className="text-[13px] text-gray-900">{person.company}, United States</p>
                <p className="mt-1 border-l-2 border-primary-200 pl-2.5 text-xs leading-[1.45] text-gray-600">
                  Matched on {person.papers} papers, including “{person.paperTitle}” (
                  {person.paperYear})
                </p>
              </div>
            </div>
          ))}
        </div>

        <div className="flex h-14 items-center gap-2.5 bg-gray-50 px-3">
          <span
            className={cn(
              'flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors duration-300',
              listening ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-900'
            )}
          >
            <Mic className="h-[18px] w-[18px]" />
          </span>
          {listening ? (
            <span className="flex h-7 min-w-0 flex-1 items-center gap-[3px]">
              {BARS.map((bar) => (
                <span
                  key={bar}
                  className="w-[3px] rounded-sm bg-primary-600"
                  style={{ height: barHeight(t, bar) }}
                />
              ))}
              <span className="ml-2.5 text-[13px] text-gray-600">Listening</span>
            </span>
          ) : (
            <span
              className={cn(
                'flex min-w-0 flex-1 items-center overflow-hidden whitespace-nowrap text-sm',
                // What is being typed stays in view where the line is too long for the box.
                sent ? 'text-gray-400' : 'justify-end text-gray-900 mobile:justify-start'
              )}
            >
              {sent ? 'Add a detail, or ask about anyone on the list' : typed}
              {!sent && <span className="ml-px inline-block h-4 w-0.5 shrink-0 bg-primary-600" />}
            </span>
          )}
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gray-900 text-white">
            <ArrowUp className="h-4 w-4" />
          </span>
        </div>
      </div>
    </div>
  );
}
