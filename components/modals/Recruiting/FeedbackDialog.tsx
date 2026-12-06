'use client';

import { useEffect, useRef, useState } from 'react';
import { toast } from 'react-hot-toast';
import { BaseModal } from '@/components/ui/BaseModal';
import { Button } from '@/components/ui/Button';
import { ChoicePills } from '@/components/ui/ChoicePills';
import { Textarea } from '@/components/ui/form/Textarea';
import { useRecruitingFeedback } from '@/hooks/useRecruitingFeedback';
import { RECRUITING_FEEDBACK_MAX_LENGTH } from '@/types/recruiting';

interface FeedbackDialogProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  /** The open search, which the note may be about; null on a new search. */
  readonly chatId: number | null;
}

type About = 'search' | 'tool';

const ABOUT_CHOICES: ReadonlyArray<{ readonly value: About; readonly label: string }> = [
  { value: 'search', label: 'This search' },
  { value: 'tool', label: 'Scientist Finder in general' },
];

const PLACEHOLDERS: Record<About, string> = {
  search: 'Did the list match what you asked for? Who is missing, or shouldn’t be here?',
  tool: 'What works, what gets in your way, what’s missing?',
};

/**
 * A note for the ResearchHub team: about the open search (its list and
 * filters go along) or about the tool as a whole. Feedback on one person is
 * given in their panel instead.
 */
export function FeedbackDialog({ isOpen, onClose, chatId }: FeedbackDialogProps) {
  const { sending, send } = useRecruitingFeedback();
  const [about, setAbout] = useState<About>('tool');
  const [comment, setComment] = useState('');
  const [failed, setFailed] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Each opening starts over, about the search when there is one.
  useEffect(() => {
    if (!isOpen) return;
    setAbout(chatId != null ? 'search' : 'tool');
    setComment('');
    setFailed(false);
    // Only on opening: the search cannot change under an open dialog.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const text = comment.trim();
  const aboutSearch = chatId != null && about === 'search';

  const submit = async () => {
    if (text === '' || sending) return;
    setFailed(false);
    const ok = await send(text, aboutSearch ? chatId : null);
    if (!ok) {
      setFailed(true);
      return;
    }
    toast.success('Thanks. Your feedback was sent.');
    onClose();
  };

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={() => {
        if (!sending) onClose();
      }}
      title="Send feedback"
      size="md"
      initialFocus={textareaRef}
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="outlined" size="sm" onClick={onClose} disabled={sending}>
            Cancel
          </Button>
          <Button size="sm" onClick={() => void submit()} disabled={sending || text === ''}>
            {sending ? 'Sending…' : 'Send'}
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <p className="text-sm text-gray-600">
          Your note goes to the ResearchHub team. To rate one person, open them from the list.
        </p>
        {chatId != null && (
          <ChoicePills
            label="About"
            value={about}
            choices={ABOUT_CHOICES}
            onChange={(value) => setAbout(value ?? 'tool')}
            hint={aboutSearch ? 'We’ll see this search’s list and filters with your note.' : null}
          />
        )}
        <Textarea
          ref={textareaRef}
          aria-label="Your feedback"
          value={comment}
          onChange={(event) => setComment(event.target.value)}
          maxLength={RECRUITING_FEEDBACK_MAX_LENGTH}
          rows={5}
          placeholder={PLACEHOLDERS[aboutSearch ? 'search' : 'tool']}
        />
        {failed && (
          <p role="alert" className="text-sm text-red-600">
            Couldn’t send your feedback. Please try again.
          </p>
        )}
      </div>
    </BaseModal>
  );
}
