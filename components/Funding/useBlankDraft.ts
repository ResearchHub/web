'use client';

import { useRef, useTransition } from 'react';
import toast from 'react-hot-toast';
import { untitledDraftTitle } from '@/components/AIMode/copy';
import { rememberWorkspaceView } from '@/components/AIMode/shell/workspaceView';
import { useFundingNotes } from '@/contexts/FundingNotesContext';
import { useOrganizationContext } from '@/contexts/OrganizationContext';
import type { Note } from '@/types/note';
import { createFundingDraft, DOCUMENT_TYPE_BY_INTENT } from './createFundingDraft';
import type { FundingIntent } from './fundingDirection';
import { useFundingDrafting } from './useFundingDrafting';

/**
 * An empty RFP or proposal to write by hand, from anywhere on the site: made
 * here, then opened in the workspace as a document alone, without a chat. The
 * workspace's start screen makes its own (`startBlank` in `useAIModeChat`),
 * which shares the draft its first message would have made.
 */
export function useBlankDraft() {
  const { selectedOrg } = useOrganizationContext();
  const { addDraft } = useFundingNotes();
  const { openDraft } = useFundingDrafting();
  // Pending until the workspace has opened, not only until the draft exists,
  // so a second press can't make a second draft.
  const [starting, startTransition] = useTransition();
  // Made, but its RFP was not attached: trying again picks it up from there.
  const unfinished = useRef<{ intent: FundingIntent; note: Note } | null>(null);

  const startBlank = (intent: FundingIntent, grantId?: string) => {
    if (starting || !selectedOrg) return;
    startTransition(async () => {
      try {
        const note = await createFundingDraft({
          orgSlug: selectedOrg.slug,
          title: untitledDraftTitle(intent),
          documentType: DOCUMENT_TYPE_BY_INTENT[intent],
          // Only its author sees it until it is published.
          grouping: 'PRIVATE',
          selectedGrantId: grantId,
          existingNote: unfinished.current?.intent === intent ? unfinished.current.note : null,
          onNoteCreated: (created) => {
            unfinished.current = { intent, note: created };
            addDraft(created);
          },
        });
        unfinished.current = null;
        rememberWorkspaceView(note.id, 'document');
        openDraft({ id: note.id, latestChatId: null });
      } catch {
        toast.error('Couldn’t start the draft. Please try again.');
      }
    });
  };

  return { startBlank, starting, canStart: selectedOrg != null && !starting };
}
