'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { PageLayout } from '@/app/layouts/PageLayout';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { useUser } from '@/contexts/UserContext';
import { announceTopicPoolsChange } from '@/hooks/useTopicPools';
import { extractApiErrorMessage } from '@/services/lib/serviceUtils';
import { TopicPoolService } from '@/services/topicPool.service';
import type { RoundPlan } from '@/types/topicPool';
import { cn } from '@/utils/styles';
import { formatDay, formatUsd, plural, poolHref } from './format';
import { DISPLAY } from './look';
import { PoolLoading } from './states';

const NEW_ACCOUNT_DAYS = 14;
const DAY_MS = 86_400_000;

type Backer = RoundPlan['questions'][number]['backers'][number];

/** Joined shortly before backing: worth a second look, since every person counts. */
const isNew = ({ joined, firstBacked }: Backer) =>
  (Date.parse(firstBacked) - Date.parse(joined)) / DAY_MS < NEW_ACCOUNT_DAYS;

function QuestionPlan({ question }: { readonly question: RoundPlan['questions'][number] }) {
  const fresh = question.backers.filter(isNew).length;
  return (
    <details className="rounded-2xl border border-gray-300 p-5">
      <summary className="cursor-pointer text-[17px] font-semibold leading-6 text-navy">
        {question.title}
        <span className="mt-1 block text-[15px] font-normal text-gray-700">
          Gets {formatUsd(question.amountUsd)} for {plural(question.backers.length, 'backer')}
          {fresh > 0 && `, ${fresh} on a new account`}
        </span>
      </summary>
      <ul className="mt-4 divide-y divide-gray-200">
        {question.backers.map((backer) => (
          <li key={backer.id} className="flex flex-wrap items-center gap-3 py-2.5 text-[15px]">
            <Avatar src={backer.profileImage} alt={backer.fullName} size={28} disableTooltip />
            <a
              href={`/author/${backer.id}`}
              target="_blank"
              rel="noreferrer"
              className="min-w-0 flex-1 font-semibold text-navy hover:underline"
            >
              {backer.fullName}
            </a>
            <span className={cn('text-gray-700', isNew(backer) && 'font-semibold text-amber-800')}>
              Joined {backer.joined}
            </span>
            <span className="w-20 text-right tabular-nums text-navy">
              {formatUsd(backer.pledgedUsd)}
            </span>
            {!backer.counts && <span className="text-red-700">Doesn’t count</span>}
          </li>
        ))}
      </ul>
    </details>
  );
}

/** `/pools/<slug>/close-round`: a moderator checks who backed what, then pays the round out. */
export function CloseRoundPage({ slug }: { readonly slug: string }) {
  const router = useRouter();
  const { user, isLoading: isUserLoading } = useUser();
  const isModerator = Boolean(user?.isModerator);
  const [plan, setPlan] = useState<RoundPlan | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);
  const [closing, setClosing] = useState(false);

  const load = useCallback(async () => {
    setChecked(false);
    try {
      setPlan(await TopicPoolService.getRoundPlan(slug));
    } catch (error) {
      setProblem(extractApiErrorMessage(error, 'We couldn’t load this round.'));
    }
  }, [slug]);

  useEffect(() => {
    if (isModerator) load();
  }, [isModerator, load]);

  if (!isModerator && !isUserLoading) {
    return (
      <PageLayout contentWidth="narrow">
        <p className="py-16 text-[17px] text-navy">Only moderators can close a round.</p>
      </PageLayout>
    );
  }
  if (!plan) {
    return (
      <PageLayout contentWidth="narrow">
        {problem ? (
          <p role="alert" className="py-16 text-[17px] text-navy">
            {problem}
          </p>
        ) : (
          <PoolLoading />
        )}
      </PageLayout>
    );
  }

  const early = new Date().toISOString().slice(0, 10) < plan.closesOn;
  const close = async () => {
    setClosing(true);
    setProblem(null);
    try {
      await TopicPoolService.closeRound(slug, { fingerprint: plan.fingerprint, early });
      announceTopicPoolsChange();
      toast.success(`Round ${plan.number} is paid out`);
      router.push(poolHref(slug));
    } catch (error) {
      setProblem(extractApiErrorMessage(error, 'We couldn’t close the round.'));
      // Someone may have backed a question meanwhile: show the split as it is now.
      await load();
      setClosing(false);
    }
  };

  return (
    <PageLayout contentWidth="narrow">
      <div className="space-y-8 py-4 tablet:!py-8">
        <div>
          <h1 className={cn(DISPLAY, 'text-[40px] leading-none text-navy')}>
            Close round {plan.number}
          </h1>
          <p className="mt-4 text-[17px] leading-7 text-gray-700">
            It pays {formatUsd(plan.paidUsd)} of {formatUsd(plan.totalUsd)} to{' '}
            {plural(plan.questions.length, 'question')}. {formatUsd(plan.leftOverUsd)} is left over.
            Open each question and check who backed it.
          </p>
        </div>

        <div className="space-y-3">
          {plan.questions.map((question) => (
            <QuestionPlan key={question.slug} question={question} />
          ))}
          {plan.questions.length === 0 && (
            <p className="rounded-2xl bg-primary-50 p-5 text-[16px] leading-6 text-navy">
              No question is ready, so nobody gets money. They all move to the next round.
            </p>
          )}
        </div>

        {plan.commitments.length > 0 && (
          <div>
            <h2 className="text-[20px] font-semibold text-navy">Who pays now</h2>
            <ul className="mt-3 divide-y divide-gray-200 text-[16px] leading-6 text-navy">
              {plan.commitments.map((commitment) => (
                <li key={commitment.label} className="flex justify-between gap-4 py-2.5">
                  <span>{commitment.label}</span>
                  <span className="text-right tabular-nums">
                    {formatUsd(commitment.paysUsd)} of {formatUsd(commitment.promisedUsd)}
                    <span className="block text-[14px] text-gray-600">
                      {commitment.paysRsc.toLocaleString('en-US', { maximumFractionDigits: 0 })}{' '}
                      RSC, plus the fee
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="space-y-4 border-t border-gray-200 pt-6">
          {early && (
            <p className="rounded-2xl bg-amber-50 p-4 text-[16px] leading-6 text-navy">
              This round is meant to close on {formatDay(plan.closesOn)}. Closing it now ends it
              early.
            </p>
          )}
          {problem && (
            <p role="alert" className="text-[16px] leading-6 text-red-700">
              {problem}
            </p>
          )}
          <label className="flex items-start gap-3 text-[16px] leading-6 text-navy">
            <input
              type="checkbox"
              checked={checked}
              onChange={(event) => setChecked(event.target.checked)}
              className="mt-1 h-4 w-4 rounded border-gray-400 text-primary-600"
            />
            I checked the backers. This can’t be undone, and everyone behind these questions gets an
            email.
          </label>
          <Button
            size="lg"
            disabled={!checked || closing}
            onClick={close}
            className="rounded-full font-semibold"
          >
            {closing ? 'Paying out…' : `Pay out ${formatUsd(plan.paidUsd)}`}
          </Button>
        </div>
      </div>
    </PageLayout>
  );
}
