import type { ReactNode } from 'react';
import { Check, X } from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import type { PoolQuestion } from '@/types/topicPool';
import { cn } from '@/utils/styles';
import { BackerNames } from './Backers';
import { backersLeft, formatDay, formatUsd, isSettled, plural, potOf } from './format';
import { ProposalList, SubmitProposal } from './Proposals';
import { Reword } from './Reword';
import { Signal } from './Signal';
import { ResultCard, StudyCard } from './Studies';
import { Verdict } from './Verdict';

/** `open` runs beside the others: proposals can come in at any time. */
type State = 'done' | 'now' | 'open' | 'next' | 'stopped';

const DOT: Record<State, string> = {
  done: 'border-navy bg-navy text-white',
  now: 'border-primary-500 bg-white',
  open: 'border-primary-500 bg-white',
  next: 'border-gray-300 bg-white',
  stopped: 'border-red-700 bg-red-700 text-white',
};

/** One stop on the line: a mark, what it is, and what happened or will happen there. */
function Checkpoint({
  id,
  state,
  title,
  note,
  action,
  children,
}: {
  readonly id: string;
  readonly state: State;
  readonly title: string;
  readonly note?: string;
  readonly action?: ReactNode;
  readonly children?: ReactNode;
}) {
  const active = state === 'now' || state === 'open';
  return (
    <li
      id={id}
      aria-current={state === 'now' ? 'step' : undefined}
      className="group relative flex scroll-mt-8 gap-3.5 pb-11 last:pb-0 tablet:!gap-6"
    >
      <span
        aria-hidden
        className={cn(
          'absolute bottom-0 left-[14.5px] top-8 w-[3px] group-last:hidden',
          state === 'done' ? 'bg-navy' : 'bg-gray-200'
        )}
      />
      <span
        className={cn(
          'relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-[3px]',
          DOT[state]
        )}
      >
        {state === 'done' && <Check className="h-4 w-4" strokeWidth={3} aria-label="Done" />}
        {state === 'stopped' && <X className="h-4 w-4" strokeWidth={3} aria-label="Stopped" />}
        {active && <span aria-hidden className="h-3 w-3 rounded-full bg-primary-500" />}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex min-h-8 flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <h2
            className={cn(
              'text-[22px] font-semibold leading-7 tracking-[-0.02em]',
              state === 'next' ? 'text-gray-600' : 'text-navy'
            )}
          >
            {title}
          </h2>
          {action}
        </div>
        {note && <p className="mt-1.5 max-w-[38em] text-[16px] leading-6 text-gray-700">{note}</p>}
        {children && <div className="mt-4">{children}</div>}
      </div>
    </li>
  );
}

function Asked({ question }: { readonly question: PoolQuestion }) {
  const { createdBy, detail, signal } = question;
  return (
    <Checkpoint
      id="asked"
      state="done"
      title={question.awaitingApproval ? 'Asked, waiting for approval' : 'Asked'}
    >
      {signal && <Signal signal={signal} />}
      {(createdBy || detail) && (
        <div className={cn('flex items-start gap-3', signal && 'mt-5')}>
          {createdBy && (
            <Avatar
              src={createdBy.profileImage}
              alt={createdBy.fullName}
              size={40}
              disableTooltip
            />
          )}
          <div className="min-w-0">
            {createdBy && (
              <b className="block text-[16px] font-semibold leading-6 text-navy">
                {createdBy.fullName}
              </b>
            )}
            {detail && <p className="text-[18px] leading-7 text-gray-800">{detail}</p>}
          </div>
        </div>
      )}
    </Checkpoint>
  );
}

function Backed({ question }: { readonly question: PoolQuestion }) {
  const { status, backers, pool, rolledOverFrom } = question;
  const gathering = status === 'GATHERING';
  const left = backersLeft(question);
  const until = formatDay(pool.closesOn);
  const note = gathering
    ? `${rolledOverFrom ? 'It moved on from the last round, and every backer came along. ' : ''}${plural(left, 'more person', 'more people')} by ${until} and a reviewer checks it.`
    : status === 'IN_ROUND'
      ? `Anyone can still join until ${until}. More backers pull in more of the pool’s money.`
      : undefined;
  return (
    <Checkpoint
      id="backers"
      state={gathering ? 'now' : 'done'}
      title={
        gathering
          ? `${backers.count} of ${backers.needed} backers`
          : `Backed by ${plural(backers.count, 'person', 'people')}`
      }
      note={note}
    >
      {backers.count > 0 && <BackerNames question={question} />}
    </Checkpoint>
  );
}

function Reviewed({ question }: { readonly question: PoolQuestion }) {
  const { status, review, check, viewer } = question;
  const [state, title]: [State, string] =
    status === 'GATHERING'
      ? ['next', 'A reviewer checks it']
      : status === 'IN_REVIEW'
        ? ['now', 'A reviewer is reading it']
        : status === 'NEEDS_REWORDING'
          ? ['now', 'It needs a new wording']
          : status === 'DECLINED'
            ? ['stopped', 'It can’t be tested']
            : ['done', 'Approved by a reviewer'];
  return (
    <Checkpoint
      id="review"
      state={state}
      title={title}
      note={
        review || state === 'done'
          ? undefined
          : 'Someone who knows the field decides if a study could answer it.'
      }
    >
      {(review || check) && (
        <div className="space-y-5">
          {review && <Verdict review={review} />}
          {status === 'NEEDS_REWORDING' && viewer.isAuthor && <Reword question={question} />}
          {check && (
            <div>
              <h3 className="text-[18px] font-semibold leading-6 text-navy">
                How a lab could check
              </h3>
              <p className="mt-1.5 text-[17px] leading-7 text-gray-800">{check.how}</p>
              <div className="mt-4 grid gap-5 text-[16px] leading-6 text-gray-800 tablet:!grid-cols-2">
                <p className="border-t-4 border-primary-500 pt-3">
                  <b className="block font-semibold text-navy">Yes, if</b>
                  {check.yesIf}
                </p>
                <p className="border-t-4 border-[#e3175f] pt-3">
                  <b className="block font-semibold text-navy">No, if</b>
                  {check.noIf}
                </p>
              </div>
            </div>
          )}
        </div>
      )}
    </Checkpoint>
  );
}

function ProposalsIn({ question }: { readonly question: PoolQuestion }) {
  const { status, proposals, takesProposals, studies } = question;
  if (!takesProposals && proposals.length === 0) {
    return status === 'ANSWERED' ? null : (
      <Checkpoint
        id="proposals"
        state="next"
        title="Scientists propose studies"
        note="Proposals open again once the question has its new wording."
      />
    );
  }
  const others = studies.length > 0;
  const title =
    proposals.length === 0
      ? 'Open for proposals'
      : plural(proposals.length, others ? 'more proposal' : 'proposal');
  return (
    <Checkpoint
      id="proposals"
      state={takesProposals ? 'open' : 'done'}
      title={title}
      note={
        takesProposals
          ? 'Scientists can say how they would study this and what it costs, at any time.'
          : undefined
      }
      action={takesProposals && <SubmitProposal question={question} />}
    >
      {proposals.length > 0 && <ProposalList question={question} />}
    </Checkpoint>
  );
}

function StudiesPicked({ question }: { readonly question: PoolQuestion }) {
  const { status, studies, pool } = question;
  const has = potOf(question);
  const how = 'ResearchHub picks from the proposals. The money can pay for more than one study.';
  if (studies.length === 0) {
    const picking = status === 'PAID';
    return (
      <Checkpoint
        id="studies"
        state={picking ? 'now' : 'next'}
        title={
          picking
            ? 'Picking the studies'
            : status === 'IN_ROUND'
              ? `Studies get picked after ${formatDay(pool.closesOn)}`
              : 'Studies get picked'
        }
        note={`${picking ? `This question has ${formatUsd(has)} for studies. ` : ''}${how}`}
      />
    );
  }
  const spent = studies.reduce((sum, { priceUsd }) => sum + priceUsd, 0);
  const done = status === 'ANSWERED';
  return (
    <Checkpoint
      id="studies"
      state={done ? 'done' : 'now'}
      title={`${plural(studies.length, 'study', 'studies')} ${done ? 'done' : 'under way'}`}
      note={`${formatUsd(spent)} of ${formatUsd(has)} goes to ${studies.length === 1 ? 'it' : 'them'}, paid out as each milestone is reached.${!done && has - spent >= 1 ? ` ${formatUsd(has - spent)} is left for another study.` : ''}`}
    >
      <ul className="space-y-4">
        {studies.map((study) => (
          <StudyCard key={study.id} study={study} />
        ))}
      </ul>
    </Checkpoint>
  );
}

function Results({ question }: { readonly question: PoolQuestion }) {
  const { studies } = question;
  const finished = studies.filter(({ result }) => result);
  if (finished.length === 0) {
    return (
      <Checkpoint id="results" state="next" title="Results" note="They come in study by study." />
    );
  }
  const all = finished.length === studies.length;
  return (
    <Checkpoint
      id="results"
      state={all ? 'done' : 'now'}
      title={
        all
          ? plural(finished.length, 'result is in', 'results are in')
          : `${finished.length} of ${studies.length} results in`
      }
    >
      <ul className="space-y-4">
        {finished.map((study) => (
          <ResultCard key={study.id} study={study} />
        ))}
      </ul>
    </Checkpoint>
  );
}

/**
 * A question's whole life down one line, from who asked it to what the studies
 * found, with the people and the work at each stop. Money has no stop of its
 * own: it shows on each study as it is paid.
 */
export function QuestionTimeline({ question }: { readonly question: PoolQuestion }) {
  const declined = question.status === 'DECLINED';
  // Once studies are picked, what is still on offer comes after them.
  const picked = isSettled(question) && question.studies.length > 0;
  return (
    <ol aria-label="Where this question is">
      <Asked question={question} />
      <Backed question={question} />
      <Reviewed question={question} />
      {!declined && (
        <>
          {!picked && <ProposalsIn question={question} />}
          <StudiesPicked question={question} />
          <Results question={question} />
          {picked && <ProposalsIn question={question} />}
        </>
      )}
    </ol>
  );
}
