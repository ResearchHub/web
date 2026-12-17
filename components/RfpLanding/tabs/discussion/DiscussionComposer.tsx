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
import { useRfpTabs } from '../RfpTabsContext';
import { discussionDoc, type DiscussionCopy } from './copy';

const FIELD =
  'block w-full resize-y rounded-[12px] border border-[color:var(--rt-line-2)] bg-[var(--rt-field)] px-4 py-3 text-[16px] leading-[1.5] text-[var(--rt-text)] outline-none placeholder:text-[var(--rt-mute)] focus:border-[var(--rt-text)]';

/** The filled button the box posts with: the page's ink, at its corners. */
export const INK_BUTTON =
  'inline-flex items-center justify-center gap-2 rounded-[var(--rt-radius)] bg-[var(--rt-text)] font-semibold text-[var(--rt-ground)] transition-opacity hover:opacity-90 disabled:opacity-50';

/**
 * Where a comment is written: one line until it is used, then the comment
 * (and the page's second field, if it asks one). Anyone can write; posting
 * asks a signed-out reader to sign in. The draft is kept in the browser, so
 * it outlives a sign-in that leaves the page.
 */
export function DiscussionComposer({
  documentId,
  copy,
}: {
  documentId: number;
  copy: DiscussionCopy;
}) {
  const { user } = useUser();
  const { createComment } = useComments();
  const { executeAuthenticatedAction } = useAuthenticatedAction();
  const { tab, discussionRequests } = useRfpTabs();
  const [open, setOpen] = useState(false);
  const [main, setMain] = useState('');
  const [second, setSecond] = useState('');
  const [posting, setPosting] = useState(false);
  // Goes up each time the field should take the cursor, at the end of its words.
  const [focusAsks, setFocusAsks] = useState(0);
  const mainRef = useRef<HTMLTextAreaElement>(null);
  const draftKey = `rfp-discussion-draft-${documentId}`;

  useEffect(() => {
    const draft = getCommentDraftById(draftKey);
    if (!draft?.main && !draft?.second) return;
    setMain(draft.main ?? '');
    setSecond(draft.second ?? '');
    setOpen(true);
  }, [draftKey]);

  const update = (next: { main?: string; second?: string }) => {
    const draft = { main, second, ...next };
    setMain(draft.main);
    setSecond(draft.second);
    if (draft.main.trim() || draft.second.trim()) setCommentDraft(draftKey, draft);
    else removeCommentDraftById(draftKey);
  };

  const openAndFocus = () => {
    setOpen(true);
    setFocusAsks((n) => n + 1);
  };

  useLayoutEffect(() => {
    const field = mainRef.current;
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
    if (tab !== 'discussion' || discussionRequests === answeredRequests.current) return;
    answeredRequests.current = discussionRequests;
    openAndFocus();
  }, [tab, discussionRequests]);

  const post = async () => {
    if (posting) return;
    setPosting(true);
    const created = await createComment(
      discussionDoc(main, copy.second ? second : '', copy.second?.prefix ?? null)
    );
    setPosting(false);
    if (!created) {
      toast.error(copy.failed);
      return;
    }
    update({ main: '', second: '' });
    setOpen(false);
    toast.success(copy.posted);
  };

  const face = user?.authorProfile ? (
    <Avatar
      src={user.authorProfile.profileImage}
      alt={user.authorProfile.fullName}
      size={40}
      disableTooltip
    />
  ) : (
    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[rgb(var(--rt-text-rgb)/0.09)] text-[var(--rt-soft)]">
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
          className="h-12 min-w-0 flex-1 truncate rounded-full border border-[color:var(--rt-line-2)] bg-[var(--rt-field)] px-5 text-left text-[16px] text-[var(--rt-mute)] transition-colors hover:border-[color:rgb(var(--rt-text-rgb)/0.5)]"
        >
          {copy.prompt}
        </button>
        <span className="hidden tablet:block">
          <button
            type="button"
            onClick={openAndFocus}
            className={cn(INK_BUTTON, 'h-12 px-6 text-[15px]')}
          >
            <Plus aria-hidden className="h-4 w-4" strokeWidth={2.2} />
            {copy.start}
          </button>
        </span>
      </div>
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (main.trim()) executeAuthenticatedAction(post);
      }}
      className="rounded-[18px] border border-[color:var(--rt-line-2)] bg-[rgb(var(--rt-text-rgb)/0.03)] p-4 tablet:p-6"
    >
      <label htmlFor="rfp-discussion-text" className="block text-[15px] font-semibold">
        {copy.label}
      </label>
      <textarea
        id="rfp-discussion-text"
        ref={mainRef}
        rows={4}
        required
        value={main}
        onChange={(e) => update({ main: e.target.value })}
        placeholder={copy.prompt}
        className={cn(FIELD, 'mt-2')}
      />
      {copy.second && (
        <>
          <label htmlFor="rfp-discussion-second" className="mt-5 block text-[15px] font-semibold">
            {copy.second.label} <span className="font-normal text-[var(--rt-mute)]">Optional</span>
          </label>
          <textarea
            id="rfp-discussion-second"
            rows={2}
            value={second}
            onChange={(e) => update({ second: e.target.value })}
            placeholder={copy.second.placeholder}
            className={cn(FIELD, 'mt-2')}
          />
        </>
      )}
      <div className="mt-5 flex flex-wrap items-center justify-end gap-x-3 gap-y-3">
        {!main.trim() && !second.trim() && (
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="h-11 px-3 text-[14.5px] font-medium text-[var(--rt-soft)] hover:text-[var(--rt-text)]"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={posting || !main.trim()}
          className={cn(INK_BUTTON, 'h-11 px-6 text-[15px]')}
        >
          {posting ? copy.posting : copy.action}
        </button>
      </div>
    </form>
  );
}
