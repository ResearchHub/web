'use client';

import { useState, type FormEvent } from 'react';
import toast from 'react-hot-toast';
import { Button } from '@/components/ui/Button';
import { useTopicPoolAction } from '@/hooks/useTopicPools';
import { extractApiErrorMessage } from '@/services/lib/serviceUtils';
import { TopicPoolService } from '@/services/topicPool.service';
import type { PoolQuestion } from '@/types/topicPool';

/** For the asker, once a reviewer sent the question back: a new wording, then back to review. */
export function Reword({ question }: { readonly question: PoolQuestion }) {
  const [title, setTitle] = useState(question.title);
  const { busy, run } = useTopicPoolAction();
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!title.trim()) return;
    try {
      await run(question.slug, () => TopicPoolService.reword(question.slug, title.trim()));
      toast.success('Sent back to the reviewer');
    } catch (error) {
      toast.error(extractApiErrorMessage(error, 'We couldn’t send it. Please try again.'));
    }
  };
  return (
    <form onSubmit={submit} className="rounded-2xl border border-gray-300 p-5">
      <label htmlFor="reword" className="text-[17px] font-semibold text-navy">
        Try another wording
      </label>
      <textarea
        id="reword"
        rows={2}
        minLength={10}
        maxLength={200}
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        className="mt-3 block w-full rounded-xl border border-gray-300 px-4 py-3 text-[17px] leading-6 text-navy focus:border-primary-500 focus:ring-primary-500"
      />
      <Button type="submit" size="lg" disabled={busy !== null} className="mt-3 rounded-full">
        {busy ? 'Sending…' : 'Send it back'}
      </Button>
    </form>
  );
}
