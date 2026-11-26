'use client';

import { useState } from 'react';
import toast from 'react-hot-toast';
import { Button } from '@/components/ui/Button';
import { PinnedFooter, type PinnedFooterContainer } from '@/components/ui/PinnedFooter';
import { notifyDafPledgesChanged } from '@/hooks/useMyDafPledges';
import { DafPledgeService } from '@/services/dafPledge.service';
import { extractApiErrorMessage } from '@/services/lib/serviceUtils';
import type { DafPledge } from '@/types/dafPledge';

interface DafGrantStatusActionsProps {
  pledge: DafPledge;
  onDone: () => void;
  /** Pins the buttons to the bottom of this drawer or side panel. */
  pinIn?: PinnedFooterContainer;
}

/** Done, and the way out for a donor who never sent the grant. */
export function DafGrantStatusActions({ pledge, onDone, pinIn }: DafGrantStatusActionsProps) {
  const [isRemoving, setIsRemoving] = useState(false);
  const canRemove = pledge.status === 'PENDING';

  const remove = async () => {
    setIsRemoving(true);
    try {
      await DafPledgeService.cancel(pledge.id);
      notifyDafPledgesChanged();
      toast.success('Gift removed');
      onDone();
    } catch (error) {
      toast.error(extractApiErrorMessage(error, 'Could not remove the gift'));
    } finally {
      setIsRemoving(false);
    }
  };

  const actions = (
    <div className="flex flex-col items-center gap-2.5">
      <Button type="button" variant="default" className="h-12 w-full text-base" onClick={onDone}>
        Done
      </Button>
      {canRemove && (
        <button
          type="button"
          onClick={remove}
          disabled={isRemoving}
          className="text-[13px] font-medium text-gray-600 hover:text-gray-900 hover:underline disabled:opacity-50"
        >
          {isRemoving ? 'Removing…' : "Didn't send it? Remove this gift"}
        </button>
      )}
    </div>
  );

  return pinIn ? (
    <PinnedFooter container={pinIn}>{actions}</PinnedFooter>
  ) : (
    <div className="pt-6">{actions}</div>
  );
}
