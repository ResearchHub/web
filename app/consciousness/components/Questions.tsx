import Link from 'next/link';
import { ArrowUpRight, ThumbsDown, ThumbsUp } from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { Icon } from '@/components/ui/icons/Icon';
import { cn } from '@/utils/styles';
import type { SetId } from '../theme';
import { QUESTIONS, type FundedExperiment, type Question } from '../data/content';
import { formatUsdShort } from '../data/rfp';
import { Figure } from './Figure';
import { TrackApplyLink } from './OrchActions';
import { Rich } from './Rich';
import { Refs, Wrap } from './Story';

function Outcome({ side, children }: { side: 'for' | 'against'; children: string }) {
  const Icon = side === 'for' ? ThumbsUp : ThumbsDown;
  return (
    <p className="flex gap-3 text-[15px] leading-[1.55]">
      <Icon
        aria-hidden
        strokeWidth={2}
        className={cn(
          'mt-[3px] h-4 w-4 shrink-0',
          side === 'for' ? 'text-[var(--o-gold)]' : 'text-[var(--o-ice)]'
        )}
      />
      <span className="text-[var(--o-soft)]">
        <span className="text-[var(--o-text)]">
          {side === 'for' ? 'Would support it: ' : 'Would count against it: '}
        </span>
        <Rich>{children}</Rich>
      </span>
    </p>
  );
}

function QuestionBlock({ q, n, flip, set }: { q: Question; n: number; flip: boolean; set: SetId }) {
  return (
    <article
      id={`q-${q.id}`}
      aria-labelledby={`q-${q.id}-title`}
      className="grid scroll-mt-24 grid-cols-1 items-center gap-8 tablet:grid-cols-12 tablet:gap-12"
    >
      <Figure
        set={set}
        sceneId={q.scene}
        figure={q.figure}
        className={cn('tablet:col-span-7', flip && 'tablet:order-2')}
      />
      <div className={cn('tablet:col-span-5', flip && 'tablet:order-1')}>
        <h3
          id={`q-${q.id}-title`}
          className="o-reveal o-serif text-[clamp(26px,2.6vw,36px)] leading-[1.12]"
        >
          <span className="text-[var(--o-gold)]">Q{n}:</span> {q.question}
        </h3>
        <p className="o-reveal mt-4 text-[16px] leading-[1.65] text-[var(--o-soft)]">
          <Rich>{q.known}</Rich>
          <Refs ids={q.sources} />
        </p>
        <div className="o-reveal mt-6 space-y-2">
          <Outcome side="for">{q.countsFor}</Outcome>
          <Outcome side="against">{q.countsAgainst}</Outcome>
        </div>
        {q.funded && q.funded.length > 0 && <Funded id={q.id} items={q.funded} />}
        <div className="mt-6">
          <TrackApplyLink label="Propose an experiment" />
        </div>
      </div>
    </article>
  );
}

/**
 * Experiments on a question recently funded on ResearchHub: a tinted callout in
 * the question's own column, so it reads as part of that question.
 */
function Funded({ id, items }: { id: string; items: FundedExperiment[] }) {
  return (
    <div
      role="group"
      aria-labelledby={`q-${id}-funded`}
      className="o-reveal mt-6 rounded-[14px] border border-[rgb(var(--o-gold-rgb)/0.22)] bg-[rgb(var(--o-gold-rgb)/0.08)] px-4 pb-2 pt-3.5"
    >
      <div
        id={`q-${id}-funded`}
        className="flex items-center gap-2 text-[13.5px] font-semibold text-[var(--o-gold)]"
      >
        {/* The left navigation's My Funding icon. */}
        <Icon name="fund" size={18} color="var(--o-gold)" />
        Recently funded
      </div>
      <p className="mt-1 text-[13px] leading-[1.5] text-[var(--o-soft)]">
        Examples of experiments on this question funded on ResearchHub.
      </p>
      <ul className="mt-2 divide-y divide-[rgb(var(--o-gold-rgb)/0.18)]">
        {items.map((e) => (
          <li key={e.href}>
            <Link href={e.href} className="group flex items-center gap-3 py-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={e.imageUrl}
                alt=""
                loading="lazy"
                className="h-[60px] w-[100px] shrink-0 rounded-[8px] bg-[rgb(var(--o-text-rgb)/0.05)] object-cover"
              />
              <div className="min-w-0 flex-1">
                <span className="line-clamp-2 text-[14px] leading-snug text-[var(--o-text)] group-hover:underline group-hover:decoration-[color:var(--o-line-2)] group-hover:underline-offset-4">
                  {e.title}
                </span>
                <div className="mt-1.5 flex items-center gap-1.5 text-[12.5px] text-[var(--o-mute)]">
                  <span className="shrink-0 tabular-nums text-[var(--o-text)] [font-family:var(--font-geist-mono),ui-monospace,monospace]">
                    {formatUsdShort(e.fundedUsd)}
                  </span>
                  <span aria-hidden>·</span>
                  <Avatar
                    src={e.authorImageUrl ?? null}
                    alt={e.author}
                    size={18}
                    disableTooltip
                    className="shrink-0"
                  />
                  <span className="truncate">{e.author}</span>
                </div>
              </div>
              <ArrowUpRight
                aria-hidden
                className="h-3.5 w-3.5 shrink-0 text-[var(--o-mute)] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
              />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * The open questions, each with a figure, alternating sides, then a short
 * text-only coda inviting any other proposal on the topic.
 */
export function Questions({ set = 'ink' }: { set?: SetId }) {
  return (
    <section aria-labelledby="questions-title" className="o-rule border-t py-24 tablet:py-32">
      <Wrap>
        <h2
          id="questions-title"
          className="o-reveal o-serif max-w-[13em] text-[clamp(32px,4vw,56px)] leading-[1.06]"
        >
          Unanswered questions about consciousness
        </h2>

        <div className="mt-16 space-y-24 tablet:mt-20 tablet:space-y-32">
          {QUESTIONS.map((q, i) => (
            <QuestionBlock key={q.id} q={q} n={i + 1} flip={i % 2 === 1} set={set} />
          ))}
        </div>

        <article
          id="q-critique"
          aria-labelledby="q-critique-title"
          className="o-rule mx-auto mt-24 max-w-[40em] scroll-mt-24 border-t pt-16 text-center tablet:mt-32"
        >
          <h3
            id="q-critique-title"
            className="o-reveal o-serif text-[clamp(26px,2.6vw,36px)] leading-[1.12]"
          >
            Have a different idea?
          </h3>
          <p className="o-reveal mx-auto mt-4 max-w-[34em] text-[16px] leading-[1.65] text-[var(--o-soft)]">
            These questions are a start, not a limit. Any rigorous proposal on how consciousness
            arises is welcome, quantum or not: an experiment we did not list, a replication, a
            critique, or a new theory with a way to test it. Each is judged on the same terms.
          </p>
          <div className="mt-6">
            <TrackApplyLink label="Propose something else" />
          </div>
        </article>
      </Wrap>
    </section>
  );
}
