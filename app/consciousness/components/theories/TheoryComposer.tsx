'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { Plus, User as UserIcon } from 'lucide-react';
import {
  getCommentDraftById,
  removeCommentDraftById,
  setCommentDraft,
} from '@/components/Comment/lib/commentDraftStorage';
import { Avatar } from '@/components/ui/Avatar';
import { useAuthenticatedAction } from '@/contexts/AuthModalContext';
import { useComments } from '@/contexts/CommentContext';
import { useUser } from '@/contexts/UserContext';
import { cn } from '@/utils/styles';
import { useRfpTabs } from '../RfpTabs';
import { theoryDoc } from './theoryDoc';

const FIELD =
  'block w-full resize-y rounded-[12px] border border-[color:var(--o-line-2)] bg-white px-4 py-3 text-[16px] leading-[1.5] text-[var(--o-text)] outline-none placeholder:text-[var(--o-mute)] focus:border-[var(--o-text)]';

/**
 * Where a theory is written: one line until it is used, then the theory and
 * how someone could test it. Anyone can write; posting asks a signed-out
 * reader to sign in. The draft is kept in the browser, so it outlives a
 * sign-in that leaves the page.
 */
export function TheoryComposer({ documentId }: { documentId: number }) {
  const { user } = useUser();
  const { createComment } = useComments();
  const { executeAuthenticatedAction } = useAuthenticatedAction();
  const { tab, theoryRequests } = useRfpTabs();
  const [open, setOpen] = useState(false);
  const [theory, setTheory] = useState('');
  const [test, setTest] = useState('');
  const [posting, setPosting] = useState(false);
  // Goes up each time the field should take the cursor, at the end of its words.
  const [focusAsks, setFocusAsks] = useState(0);
  const theoryRef = useRef<HTMLTextAreaElement>(null);
  const draftKey = `theory-draft-${documentId}`;

  useEffect(() => {
    const draft = getCommentDraftById(draftKey);
    if (!draft?.theory && !draft?.test) return;
    setTheory(draft.theory ?? '');
    setTest(draft.test ?? '');
    setOpen(true);
  }, [draftKey]);

  const update = (next: { theory?: string; test?: string }) => {
    const draft = { theory, test, ...next };
    setTheory(draft.theory);
    setTest(draft.test);
    if (draft.theory.trim() || draft.test.trim()) setCommentDraft(draftKey, draft);
    else removeCommentDraftById(draftKey);
  };

  const openAndFocus = () => {
    setOpen(true);
    setFocusAsks((n) => n + 1);
  };

  useLayoutEffect(() => {
    const field = theoryRef.current;
    if (!field || focusAsks === 0) return;
    field.focus({ preventScroll: true });
    // The bar's button can ask from far down the list, with the field off screen.
    field.scrollIntoView({ block: 'center' });
    field.setSelectionRange(field.value.length, field.value.length);
  }, [focusAsks]);

  // Asked for from another tab: answered once this one is on screen, since a
  // hidden field can't take the cursor.
  const answeredRequests = useRef(0);
  useEffect(() => {
    if (tab !== 'theories' || theoryRequests === answeredRequests.current) return;
    answeredRequests.current = theoryRequests;
    openAndFocus();
  }, [tab, theoryRequests]);

  const post = async () => {
    if (posting) return;
    setPosting(true);
    const created = await createComment(theoryDoc(theory, test));
    setPosting(false);
    if (!created) {
      toast.error('Your theory couldn’t be added. Please try again.');
      return;
    }
    update({ theory: '', test: '' });
    setOpen(false);
    toast.success('Your theory is added.');
  };

  const face = user?.authorProfile ? (
    <Avatar
      src={user.authorProfile.profileImage}
      alt={user.authorProfile.fullName}
      size={40}
      disableTooltip
    />
  ) : (
    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[rgb(var(--o-text-rgb)/0.09)] text-[var(--o-soft)]">
      <UserIcon aria-hidden className="h-5 w-5" />
    </span>
  );

  if (!open) {
    return (
      <div className="flex items-center gap-3">
        <span className="shrink-0">{face}</span>
        <button
          type="button"
          onClick={openAndFocus}
          className="h-12 min-w-0 flex-1 truncate rounded-full border border-[color:var(--o-line-2)] bg-white px-5 text-left text-[16px] text-[var(--o-mute)] transition-colors hover:border-[color:rgb(var(--o-text-rgb)/0.5)]"
        >
          I think consciousness is…
        </button>
        <span className="hidden tablet:block">
          <button
            type="button"
            onClick={openAndFocus}
            className="o-btn o-btn-ink h-12 px-6 text-[15px]"
          >
            <Plus aria-hidden className="h-4 w-4" strokeWidth={2.2} />
            Add your theory
          </button>
        </span>
      </div>
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (theory.trim()) executeAuthenticatedAction(post);
      }}
      className="rounded-[18px] border border-[color:var(--o-line-2)] bg-[rgb(255_255_255/0.55)] p-4 tablet:p-6"
    >
      <label htmlFor="theory-text" className="block text-[15px] font-semibold">
        Your theory
      </label>
      <textarea
        id="theory-text"
        ref={theoryRef}
        rows={4}
        required
        value={theory}
        onChange={(e) => update({ theory: e.target.value })}
        placeholder="I think consciousness is…"
        className={cn(FIELD, 'mt-2')}
      />
      <label htmlFor="theory-test" className="mt-5 block text-[15px] font-semibold">
        How could someone test it?{' '}
        <span className="font-normal text-[var(--o-mute)]">Optional</span>
      </label>
      <textarea
        id="theory-test"
        rows={2}
        value={test}
        onChange={(e) => update({ test: e.target.value })}
        placeholder="An experiment that would support it, or prove it wrong"
        className={cn(FIELD, 'mt-2')}
      />
      <div className="mt-5 flex flex-wrap items-center justify-end gap-x-3 gap-y-3">
        {!user && (
          <p className="mr-auto text-[13.5px] text-[var(--o-mute)]">You sign in when you add it.</p>
        )}
        {!theory.trim() && !test.trim() && (
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="h-11 px-3 text-[14.5px] font-medium text-[var(--o-soft)] hover:text-[var(--o-text)]"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={posting || !theory.trim()}
          className="o-btn o-btn-ink h-11 px-6 text-[15px]"
        >
          {posting ? 'Adding…' : 'Add your theory'}
        </button>
      </div>
    </form>
  );
}
