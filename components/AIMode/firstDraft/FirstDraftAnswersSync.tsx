'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useFormContext, useWatch } from 'react-hook-form';
import { usePublishingController } from '@/components/Notebook/PublishingForm';
import type { PublishingFormData } from '@/components/Notebook/PublishingForm/schema';
import { usePublishingHost } from '@/contexts/PublishingHostContext';
import type { NoteWithContent } from '@/types/note';
import { joinNames } from '../document/masthead/mastheadWidgets';
import type { FirstDraftAnswers, FirstDraftQuestions } from './useFirstDraftQuestions';

const WRITE = { shouldDirty: true, shouldValidate: true } as const;

/** Answers given while the assistant was at work, and the refresh they were given after. */
interface Defended {
  readonly answers: FirstDraftAnswers;
  readonly since: NoteWithContent | null;
}

interface FirstDraftAnswersSyncProps {
  readonly questions: FirstDraftQuestions;
  /** The note as fetched again once a turn on it has settled (the document's `details`). */
  readonly refreshedNote: NoteWithContent | null;
  /** A turn on the document is under way, or a message to it is on its way. */
  readonly assistantWorking: boolean;
}

/**
 * Puts what was answered while the RFP or proposal was drafted into its
 * Details, as if it had been entered in the document's header, and saves them
 * at once, so the assistant (`read_rfp_details`, `read_proposal_details`) and
 * the publish dialog both have them.
 * Reports back what the header has. Rendered inside the publishing form. An
 * answer given before the document had loaded waits for it.
 *
 * The person's word wins: an answer given while the assistant was at work is
 * written again if that turn set the field to something else, once the
 * turn's own writes have reached the form.
 */
export function FirstDraftAnswersSync({
  questions,
  refreshedNote,
  assistantWorking,
}: FirstDraftAnswersSyncProps) {
  const { note, isPublished } = usePublishingController();
  const { saveDetailsNow } = usePublishingHost();
  const { getValues, setValue } = useFormContext<PublishingFormData>();
  const budget = useWatch<PublishingFormData, 'budget'>({ name: 'budget' });
  const organization = useWatch<PublishingFormData, 'organization'>({ name: 'organization' });
  const authors = useWatch<PublishingFormData, 'authors'>({ name: 'authors' });
  const { unsaved, markSaved, setDetails, meAsAuthor } = questions;

  // The form fills itself from a loaded note in an effect that runs after this
  // component's own, so what is written here waits one render more.
  const noteId = note?.id ?? null;
  const [filledFor, setFilledFor] = useState<number | null>(null);
  useEffect(() => setFilledFor(noteId), [noteId]);
  const ready = noteId != null && filledFor === noteId && !isPublished;

  /** Writes the answers the form doesn't already have; says whether it wrote any. */
  const write = useCallback(
    ({
      amount,
      from,
      contact,
      visibility,
      goal,
      coauthors,
      isPublic,
    }: FirstDraftAnswers): boolean => {
      let wrote = false;
      // An RFP's amount and a proposal's goal are the same field. "Not sure
      // yet" is no answer to write: it leaves whatever is there.
      const budget = amount || goal;
      if (budget && budget !== (getValues('budget') ?? '')) {
        setValue('budget', budget, WRITE);
        wrote = true;
      }
      if (from != null && from !== (getValues('organization') ?? '')) {
        setValue('organization', from, WRITE);
        wrote = true;
      }
      if (contact != null) {
        const contacts = getValues('contacts');
        if (contacts.length !== 1 || contacts[0].value !== contact.value) {
          setValue('contacts', [contact], WRITE);
          wrote = true;
        }
      }
      if (visibility != null && visibility !== getValues('applicationVisibility')) {
        setValue('applicationVisibility', visibility, WRITE);
        wrote = true;
      }
      // Added to the authors already there, the person asking among them;
      // "Just me" takes no one away.
      if (coauthors != null && coauthors.length > 0) {
        const current = getValues('authors');
        const added = coauthors.filter(
          (person) => !current.some((author) => author.value === person.value)
        );
        if (added.length > 0) {
          setValue('authors', [...current, ...added], WRITE);
          wrote = true;
        }
      }
      if (isPublic != null && isPublic !== (getValues('isPublic') !== false)) {
        setValue('isPublic', isPublic, WRITE);
        wrote = true;
      }
      return wrote;
    },
    [getValues, setValue]
  );

  const defendedRef = useRef<Defended | null>(null);
  useEffect(() => {
    if (!ready || unsaved == null) return;
    write(unsaved);
    markSaved(unsaved);
    if (assistantWorking) {
      const defended = defendedRef.current;
      defendedRef.current = {
        answers: { ...defended?.answers, ...unsaved },
        since: defended ? defended.since : refreshedNote,
      };
    }
    // Not left to the usual pause: the assistant reads the Details as it
    // writes, and so does this page once the turn has settled.
    void saveDetailsNow();
  }, [ready, unsaved, assistantWorking, refreshedNote, write, markSaved, saveDetailsNow]);

  // A turn has settled and its writes have been fetched. The form takes the
  // fields the server changed in an effect that runs after this component's
  // own, so they are compared a render later.
  const [seenRefresh, setSeenRefresh] = useState<NoteWithContent | null>(null);
  useEffect(() => setSeenRefresh(refreshedNote), [refreshedNote]);
  useEffect(() => {
    const defended = defendedRef.current;
    if (!ready || defended == null || seenRefresh == null) return;
    if (seenRefresh === defended.since || seenRefresh.id !== noteId) return;
    defendedRef.current = null;
    if (write(defended.answers)) void saveDetailsNow();
  }, [ready, seenRefresh, noteId, write, saveDetailsNow]);

  useEffect(() => {
    if (!ready || noteId == null) return;
    const others = (authors ?? []).filter((author) => author.value !== meAsAuthor);
    setDetails({
      noteId,
      amount: budget || null,
      organization: organization?.trim() || null,
      coauthors: joinNames(others.map((author) => author.label)) || null,
    });
  }, [ready, noteId, budget, organization, authors, meAsAuthor, setDetails]);

  return null;
}
