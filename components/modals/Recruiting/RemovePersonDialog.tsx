'use client';

import { useRef } from 'react';
import { BaseModal } from '@/components/ui/BaseModal';
import { Button } from '@/components/ui/Button';
import type { RecruitingPerson } from '@/types/recruiting';

interface RemovePersonDialogProps {
  /** The people to remove; null while closed. */
  readonly people: readonly RecruitingPerson[] | null;
  readonly removing: boolean;
  readonly onCancel: () => void;
  readonly onConfirm: () => void;
  /** A free account's list, which shows only its top people. */
  readonly lockedList?: boolean;
}

/** Confirms removing one person or several, which the server cannot undo. */
export function RemovePersonDialog({
  people,
  removing,
  onCancel,
  onConfirm,
  lockedList = false,
}: RemovePersonDialogProps) {
  // Who it is about outlives `people` while the dialog animates closed.
  const shownRef = useRef<readonly RecruitingPerson[]>([]);
  if (people != null) shownRef.current = people;
  const shown = shownRef.current;
  const several = shown.length > 1;

  return (
    <BaseModal
      isOpen={people != null}
      onClose={() => {
        if (!removing) onCancel();
      }}
      title="Remove from list?"
      size="sm"
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="outlined" size="sm" onClick={onCancel} disabled={removing}>
            Cancel
          </Button>
          <Button variant="destructive" size="sm" onClick={onConfirm} disabled={removing}>
            {removing ? 'Removing…' : 'Remove'}
          </Button>
        </div>
      }
    >
      <p className="text-sm text-gray-600">
        <span className="font-medium text-gray-900">
          {several ? `${shown.length} people` : shown[0]?.name}
        </span>{' '}
        will be taken off this search’s list, and the agent won’t add them back. This can’t be
        undone.
      </p>
      {lockedList && (
        <p className="mt-2 text-sm text-gray-600">
          On a free search their {several ? 'places stay' : 'place stays'} empty: no one else from
          the list moves up.
        </p>
      )}
    </BaseModal>
  );
}
