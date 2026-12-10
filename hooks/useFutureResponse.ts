import { useEffect, useRef, useState } from 'react';
import { FutureFormService, futureFormId } from '@/services/future-form.service';

type Stage = 'idea' | 'contact' | 'done';
// Only the response ID (and whether contact details were sent) survives a
// refresh, so every idea and contact row from one tab shares an ID. The page
// itself always reopens on a blank idea.
type Visitor = { id: string; contacted: boolean };

function read(key: string): Visitor | null {
  try {
    const data = JSON.parse(sessionStorage.getItem(key) || 'null');
    return data && typeof data.id === 'string'
      ? { id: data.id, contacted: !!data.contacted }
      : null;
  } catch {
    return null;
  }
}

function write(key: string, data: Visitor) {
  try {
    sessionStorage.setItem(key, JSON.stringify(data));
  } catch {
    // Private browsing/storage restrictions must not prevent a submission.
  }
}

function newId() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function useFutureResponse(edition: string) {
  const [mode, setMode] = useState<'event' | 'review'>('event');
  const [ready, setReady] = useState(false);
  const [stage, setStage] = useState<Stage>('idea');
  const [idea, setIdea] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const locked = useRef(false);
  const visitor = useRef<Visitor>({ id: '', contacted: false });
  const key = useRef('');

  useEffect(() => {
    const review = new URLSearchParams(location.search).get('preview') === '1';
    key.current = review ? `rh:future:preview:${edition}` : `rh:future:${futureFormId}`;
    visitor.current = read(key.current) || { id: newId(), contacted: false };
    write(key.current, visitor.current);
    setMode(review ? 'review' : 'event');
    setReady(true);
  }, [edition]);

  async function submit(data: { idea: string } | { name: string; email: string }) {
    if (locked.current || !ready) return;
    const isIdea = 'idea' in data;
    if ((isIdea && stage !== 'idea') || (!isIdea && stage !== 'contact')) return;
    const text = idea.trim();
    if ((isIdea && !text) || (!isIdea && !data.name && !data.email)) return;
    locked.current = true;
    setBusy(true);
    setError('');
    try {
      if (mode === 'event')
        await FutureFormService.send(visitor.current.id, isIdea ? { idea: text } : data);
      if (!isIdea) {
        visitor.current = { ...visitor.current, contacted: true };
        write(key.current, visitor.current);
      }
      // Someone who already left details goes straight to the thank-you.
      setStage(isIdea && !visitor.current.contacted ? 'contact' : 'done');
    } catch {
      setError(
        isIdea
          ? 'Couldn’t send your idea. Check your connection and try again.'
          : 'Couldn’t send your details. Your idea is already in. Try again, or choose No thanks.'
      );
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }

  function skip() {
    if (locked.current || stage !== 'contact') return;
    setError('');
    setStage('done');
  }

  function another() {
    if (locked.current || stage !== 'done') return;
    setIdea('');
    setError('');
    setStage('idea');
  }

  return {
    review: mode === 'review',
    ready,
    stage,
    busy,
    error,
    idea,
    setIdea,
    submit,
    skip,
    another,
  };
}
