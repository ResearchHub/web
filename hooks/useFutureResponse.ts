import { useEffect, useRef, useState } from 'react';
import { FutureFormService, futureFormReady } from '@/services/future-form.service';

type Stage = 'idea' | 'contact' | 'done';
type RecordState = { id: string; idea: string; stage: Stage };

function read(key: string): RecordState | null {
  try {
    const data = JSON.parse(sessionStorage.getItem(key) || 'null');
    return data &&
      typeof data.id === 'string' &&
      typeof data.idea === 'string' &&
      ['idea', 'contact', 'done'].includes(data.stage)
      ? data
      : null;
  } catch {
    return null;
  }
}

function write(key: string, data: RecordState) {
  try {
    sessionStorage.setItem(key, JSON.stringify(data));
  } catch {
    // Private browsing/storage restrictions must not prevent a submission.
  }
}

export function useFutureResponse(edition: string) {
  const [mode, setMode] = useState<'event' | 'review' | 'local'>('event');
  const [ready, setReady] = useState(false);
  const [stage, setStage] = useState<Stage>('idea');
  const [idea, setIdea] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const locked = useRef(false);
  const id = useRef('');
  const key = useRef('');

  useEffect(() => {
    const review = new URLSearchParams(location.search).get('preview') === '1';
    const local = process.env.NODE_ENV === 'development' && !futureFormReady;
    key.current =
      review || local
        ? `rh:future:preview:${edition}`
        : `rh:future:${process.env.NEXT_PUBLIC_FUTURE_FORM_ID}`;
    const saved = read(key.current);
    id.current = saved?.id || '';
    setStage(saved?.stage || 'idea');
    setIdea(saved?.idea || '');
    setMode(review ? 'review' : local ? 'local' : 'event');
    setReady(true);
  }, [edition]);

  async function submit(data: { idea: string } | { name: string; email: string }) {
    if (locked.current || !ready) return;
    const isIdea = 'idea' in data;
    if ((isIdea && stage !== 'idea') || (!isIdea && stage !== 'contact')) return;
    const text = idea.trim();
    if ((isIdea && !text) || (!isIdea && !data.name && !data.email)) return;
    if (mode === 'event' && !futureFormReady) {
      setError('Ideas aren’t being collected yet. Please try again later.');
      return;
    }
    locked.current = true;
    setBusy(true);
    setError('');
    try {
      if (!id.current) {
        const bytes = crypto.getRandomValues(new Uint8Array(16));
        id.current = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
      }
      // Stash the answer under a stable ID before dispatch, so a failed
      // request (including a reload) can be retried without losing the text.
      if (isIdea) write(key.current, { id: id.current, idea: text, stage: 'idea' });
      if (mode === 'event')
        await FutureFormService.send(id.current, isIdea ? { idea: text } : data);
      const next = isIdea ? 'contact' : 'done';
      write(key.current, { id: id.current, idea: text, stage: next });
      setStage(next);
    } catch {
      setError(
        isIdea
          ? 'Couldn’t send your idea. Check your connection and try again.'
          : 'Couldn’t send your details. Your earlier idea is unaffected. Try again or skip.'
      );
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }

  function skip() {
    if (locked.current || stage !== 'contact') return;
    write(key.current, { id: id.current, idea: idea.trim(), stage: 'done' });
    setError('');
    setStage('done');
  }

  return { review: mode === 'review', ready, stage, busy, error, idea, setIdea, submit, skip };
}
