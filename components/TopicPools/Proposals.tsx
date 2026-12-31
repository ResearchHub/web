'use client';

import { useId, useState, type FormEvent } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { Avatar } from '@/components/ui/Avatar';
import { BaseModal } from '@/components/ui/BaseModal';
import { Button } from '@/components/ui/Button';
import { useAuthenticatedAction } from '@/contexts/AuthModalContext';
import { useUser } from '@/contexts/UserContext';
import { useTopicPoolAction } from '@/hooks/useTopicPools';
import { extractApiErrorMessage } from '@/services/lib/serviceUtils';
import { TopicPoolService } from '@/services/topicPool.service';
import type { PoolQuestion, QuestionProposal } from '@/types/topicPool';
import { formatUsd, plural, proposalHref } from './format';

const FIELD =
  'mt-1.5 block w-full rounded-xl border border-gray-300 px-4 py-3 text-[17px] leading-6 text-navy focus:border-primary-500 focus:ring-primary-500';
const LABEL = 'block text-[16px] font-semibold text-navy';

/**
 * What a scientist would do and what they ask for. It never says the question's
 * money covers it: nothing is promised until studies are picked.
 */
function ProposalRow({
  question,
  proposal,
}: {
  readonly question: PoolQuestion;
  readonly proposal: QuestionProposal;
}) {
  const { author, title, plan, priceUsd, months, raisedUsd, isViewer } = proposal;
  return (
    <li className="rounded-2xl border border-gray-300 p-5 tablet:!p-6">
      <div className="flex items-center gap-3">
        <Avatar src={author.profileImage} alt={author.fullName} size={40} disableTooltip />
        <p className="min-w-0 flex-1 text-[15px] leading-5 text-gray-700">
          <b className="block text-[16px] font-semibold text-navy">
            {isViewer ? 'You' : author.fullName}
          </b>
          {author.headline}
        </p>
        <p className="text-right text-[15px] leading-5 text-gray-700">
          Asks for
          <b className="block text-[19px] font-semibold leading-6 tabular-nums text-navy">
            {formatUsd(priceUsd)}
          </b>
        </p>
      </div>
      <h3 className="mt-4 text-[19px] font-semibold leading-[26px] tracking-[-0.015em] text-navy">
        <Link href={proposalHref(question, proposal)} className="hover:underline">
          {title}
        </Link>
      </h3>
      <p className="mt-1.5 text-[16px] leading-6 text-gray-700">{plan}</p>
      <p className="mt-3 text-[15px] leading-[22px] text-gray-700">
        Takes {plural(months, 'month')}.
        {raisedUsd > 0 && ` ${formatUsd(raisedUsd)} given to it directly so far.`}
        {proposal.awaitingApproval && ' Waiting for a moderator before others can see it.'}
      </p>
      <PickStudy question={question} proposal={proposal} />
    </li>
  );
}

/** For a moderator, once the round paid: picks this study and pays its first part. */
function PickStudy({
  question,
  proposal,
}: {
  readonly question: PoolQuestion;
  readonly proposal: QuestionProposal;
}) {
  const { user } = useUser();
  const { busy, run } = useTopicPoolAction();
  const [sure, setSure] = useState(false);
  const paid = question.status === 'PAID' || question.status === 'STUDYING';
  if (!user?.isModerator || !paid || proposal.awaitingApproval) return null;
  const pick = async () => {
    if (!sure) return setSure(true);
    try {
      await run(question.slug, () => TopicPoolService.award(question.slug, proposal.id));
      toast.success('Picked. The first part is paid.');
    } catch (error) {
      setSure(false);
      toast.error(extractApiErrorMessage(error, 'We couldn’t pay it. Please try again.'));
    }
  };
  return (
    <div className="mt-4 flex flex-wrap items-center gap-3">
      <Button
        variant={sure ? 'default' : 'outlined'}
        disabled={busy !== null}
        onClick={pick}
        className="rounded-full"
      >
        {busy
          ? 'Paying…'
          : sure
            ? `Yes, pay ${formatUsd(proposal.priceUsd * 0.4)} now`
            : 'Pick this study'}
      </Button>
      {sure && !busy && (
        <span className="text-[15px] leading-6 text-gray-700">
          40% goes to {proposal.author.fullName} now. It can’t be undone.
        </span>
      )}
    </div>
  );
}

function ProposeForm({
  question,
  onSent,
}: {
  readonly question: PoolQuestion;
  readonly onSent: () => void;
}) {
  const id = useId();
  const { busy, run } = useTopicPoolAction();
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const text = (name: string) => String(fields.get(name) ?? '').trim();
    try {
      await run(question.slug, () =>
        TopicPoolService.propose(question.slug, {
          title: text('title'),
          plan: text('plan'),
          priceUsd: Number(text('price')),
          months: Number(text('months')),
        })
      );
      onSent();
      toast.success('Your proposal is in.');
    } catch (error) {
      toast.error(extractApiErrorMessage(error, 'We couldn’t send it. Please try again.'));
    }
  };
  return (
    <form onSubmit={submit} className="space-y-5">
      <p className="text-[17px] leading-7 text-gray-700">{question.title}</p>
      <div>
        <label htmlFor={`${id}title`} className={LABEL}>
          Your study in one line
        </label>
        <input
          id={`${id}title`}
          name="title"
          required
          minLength={10}
          maxLength={140}
          className={FIELD}
        />
      </div>
      <div>
        <label htmlFor={`${id}plan`} className={LABEL}>
          How you would test it
        </label>
        <textarea id={`${id}plan`} name="plan" required minLength={50} rows={4} className={FIELD} />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label htmlFor={`${id}price`} className={LABEL}>
            Cost in dollars
          </label>
          <input
            id={`${id}price`}
            name="price"
            type="number"
            min={1}
            step={1}
            required
            className={FIELD}
          />
        </div>
        <div>
          <label htmlFor={`${id}months`} className={LABEL}>
            Months it takes
          </label>
          <input
            id={`${id}months`}
            name="months"
            type="number"
            min={1}
            max={60}
            step={1}
            required
            className={FIELD}
          />
        </div>
      </div>
      <Button
        type="submit"
        size="lg"
        disabled={busy !== null}
        className="w-full rounded-full font-semibold"
      >
        {busy ? 'Sending…' : 'Send my proposal'}
      </Button>
    </form>
  );
}

/** Opens the form, after signing in. */
export function SubmitProposal({ question }: { readonly question: PoolQuestion }) {
  const [writing, setWriting] = useState(false);
  const { executeAuthenticatedAction } = useAuthenticatedAction();
  return (
    <>
      <Button
        variant="outlined"
        onClick={() => executeAuthenticatedAction(() => setWriting(true))}
        className="h-11 rounded-full border-navy px-5 text-[16px] font-semibold text-navy"
      >
        Submit a proposal
      </Button>
      <BaseModal
        isOpen={writing}
        onClose={() => setWriting(false)}
        maxWidth="max-w-[600px]"
        padding="p-5 tablet:!p-8"
        title={
          <span className="text-[20px] font-semibold leading-7 text-navy">Submit a proposal</span>
        }
      >
        <ProposeForm question={question} onSent={() => setWriting(false)} />
      </BaseModal>
    </>
  );
}

/** Scientists' offers to answer a question. */
export function ProposalList({ question }: { readonly question: PoolQuestion }) {
  return (
    <ul className="space-y-4">
      {question.proposals.map((proposal) => (
        <ProposalRow key={proposal.id} question={question} proposal={proposal} />
      ))}
    </ul>
  );
}
