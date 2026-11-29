'use client';

import { useRef } from 'react';
import { BaseModal } from '@/components/ui/BaseModal';
import { Button } from '@/components/ui/Button';
import type { RecruitingPerson } from '@/types/recruiting';

interface RemovePersonDialogProps {
  /** The person to remove; null while closed. */
  readonly person: RecruitingPerson | null;
  readonly removing: boolean;
  readonly onCancel: () => void;
  readonly onConfirm: () => void;
  /** A free account's list, which shows only its top people. */
  readonly lockedList?: boolean;
}

/** Confirms a removal, which the server cannot undo. */
export function RemovePersonDialog({
  person,
  removing,
  onCancel,
  onConfirm,
  lockedList = false,
}: RemovePersonDialogProps) {
  // Who it is about outlives `person` while the dialog animates closed.
  const shownRef = useRef<RecruitingPerson | null>(person);
  if (person != null) shownRef.current = person;
  const shown = shownRef.current;

  return (
    <BaseModal
      isOpen={person != null}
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
        <span className="font-medium text-gray-900">{shown?.name}</span> will be taken off this
        search’s list, and the agent won’t add them back. This can’t be undone.
      </p>
      {lockedList && (
        <p className="mt-2 text-sm text-gray-600">
          On a free search their place stays empty: no one else from the list moves up.
        </p>
      )}
    </BaseModal>
  );
}
