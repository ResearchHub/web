'use client';

import { useState } from 'react';
import { Share } from 'lucide-react';
import type { PoolQuestion } from '@/types/topicPool';
import { cn } from '@/utils/styles';
import { BackerSeats } from './Backers';
import { backersLeft, formatDay, formatUsd, isSettled, potOf } from './format';
import { DISPLAY } from './look';
import { WhyMorePeople } from './MorePeople';
import { AmountChoice, PANEL, PANEL_BUTTON } from './PanelChoice';
import { PotBar } from './PotBar';
import { usePoolQuestionActions } from './usePoolQuestionActions';

const AMOUNTS = [5, 10, 25, 100];

/** The panel's label before a question is in the round, when it isn't gathering backers. */
const BEFORE_ROUND: Partial<Record<PoolQuestion['status'], string>> = {
  IN_REVIEW: 'With a reviewer',
  NEEDS_REWORDING: 'Needs a new wording',
  DECLINED: 'Can’t be tested',
};

/** What the panel says under its buttons: what happens to the money next. */
function footOf(question: PoolQuestion): string {
  const { closesOn } = question.pool;
  const day = formatDay(closesOn);
  switch (question.status) {
    case 'GATHERING':
      return `Short of ${question.backers.needed} on ${day}? Your money stays with this question, and it moves to the next round.`;
    case 'IN_REVIEW':
      return 'If the reviewer says it can’t be tested, you get your money back as funding credits.';
    case 'NEEDS_REWORDING':
      return 'Backers’ money waits while the question gets a new wording.';
    case 'IN_ROUND':
      return `The pool’s part can change until it pays out on ${day}.`;
    case 'DECLINED':
      return 'Every backer has their money back. Card payments came back as funding credits, to use on another question.';
    default:
      return '';
  }
}

/** The blue panel beside a question: how far along it is, and the way to back it. */
export function PledgePanel({ question }: { readonly question: PoolQuestion }) {
  const [amount, setAmount] = useState(25);
  const { pledge, share } = usePoolQuestionActions();
  const { status, backers, viewer, pool } = question;
  const left = backersLeft(question);
  const mine = viewer.pledgedUsd > 0;
  const inRound = status === 'IN_ROUND';
  const settled = isSettled(question);
  const open = !settled && status !== 'DECLINED' && !question.awaitingApproval;
  // Once you are in, or when it is your question, telling people comes first.
  const shareFirst = (mine || viewer.isAuthor) && status === 'GATHERING';

  const pledgeButton = open && (
    <button
      key="pledge"
      type="button"
      onClick={() => pledge(question, amount)}
      disabled={amount === 0}
      className={cn(PANEL_BUTTON.base, shareFirst ? PANEL_BUTTON.hollow : PANEL_BUTTON.filled)}
    >
      {amount === 0 ? 'Enter an amount' : `${mine ? 'Add' : 'Back with'} ${formatUsd(amount)}`}
    </button>
  );
  const shareButton = !question.awaitingApproval && (
    <button
      key="share"
      type="button"
      onClick={() => share(question)}
      className={cn(PANEL_BUTTON.base, shareFirst ? PANEL_BUTTON.filled : PANEL_BUTTON.hollow)}
    >
      <Share className="h-5 w-5" aria-hidden />
      {status === 'GATHERING' && left > 0 ? `Share to find ${left} more` : 'Share'}
    </button>
  );

  return (
    <aside aria-label="Back this question" className={PANEL}>
      <p className="flex justify-between gap-4 text-[16px] font-semibold">
        <span>
          {settled
            ? 'Funded'
            : inRound
              ? 'Open to back'
              : question.awaitingApproval
                ? 'Waiting for approval'
                : (BEFORE_ROUND[status] ?? 'Gathering backers')}
        </span>
        {open && <span className="font-medium">Closes {formatDay(pool.closesOn)}</span>}
      </p>

      {inRound || settled ? (
        <div>
          <p className={cn(DISPLAY, 'text-[56px] leading-none tabular-nums')}>
            {formatUsd(potOf(question))}
          </p>
          <p className="mt-2 text-[17px] font-medium">{settled ? 'raised' : 'raised so far'}</p>
          <div className="mt-5">
            <PotBar question={question} onDark />
          </div>
        </div>
      ) : (
        <div>
          <p className={cn(DISPLAY, 'text-[56px] leading-none')}>
            {left > 0 ? `${backers.count} of ${backers.needed}` : backers.count}
          </p>
          <p className="mt-2 text-[17px] font-medium leading-6">
            {status === 'IN_REVIEW'
              ? 'backers. A reviewer is reading it now.'
              : left > 0
                ? `backers. ${left} more and a reviewer checks it.`
                : 'backers.'}
          </p>
          <BackerSeats {...backers} onDark className="mt-5" />
        </div>
      )}

      {open && <AmountChoice amounts={AMOUNTS} value={amount} onChange={setAmount} />}
      <div className="flex flex-col gap-2.5">
        {shareFirst ? [shareButton, pledgeButton] : [pledgeButton, shareButton]}
      </div>
      <div className="text-[16px] font-medium leading-6">
        {mine && `You’re in for ${formatUsd(viewer.pledgedUsd)}. `}
        {question.awaitingApproval
          ? 'A moderator checks new questions before anyone can see them. We’ll let you know.'
          : footOf(question)}
        {inRound && <WhyMorePeople faces={backers.people} className="mt-1" />}
      </div>
    </aside>
  );
}
