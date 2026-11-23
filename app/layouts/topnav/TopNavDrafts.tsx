'use client';

import { useState } from 'react';
import { FileText } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/Popover';
import { useAuthModalContext } from '@/contexts/AuthModalContext';
import { useFundingNotes } from '@/contexts/FundingNotesContext';
import { useUser } from '@/contexts/UserContext';
import { SidebarDocuments } from '../components/SidebarDocuments';

/**
 * The top bar's Drafts button, always there: the count of drafts, and the
 * sidebar's own drafts list in a panel under it, with New draft and See all.
 * Signed out, the panel asks the visitor to log in first.
 */
export function TopNavDrafts() {
  const [open, setOpen] = useState(false);
  const { user } = useUser();
  const { showAuthModal } = useAuthModalContext();
  const { status, draftCount } = useFundingNotes();
  const close = () => setOpen(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={draftCount > 0 ? `Drafts, ${draftCount}` : 'Drafts'}
          className="inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-gray-200 bg-white px-2.5 text-sm font-medium text-gray-700 transition-colors hover:border-gray-300 hover:bg-gray-50 data-[state=open]:bg-gray-50 tablet:!px-3"
        >
          <FileText className="h-4 w-4" aria-hidden="true" />
          <span className="hidden tablet:!inline">Drafts</span>
          {status === 'ready' && draftCount > 0 && (
            <span className="rounded-full bg-primary-50 px-1.5 text-[11px] font-semibold leading-[18px] text-primary-700">
              {draftCount}
            </span>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[300px] p-1.5">
        {!user && (
          <div className="border-b border-gray-100 px-2.5 pb-3 pt-1.5">
            <p className="text-[13px] text-gray-500">Your drafts are saved to your account.</p>
            <Button
              size="sm"
              className="mt-2"
              onClick={() => {
                close();
                showAuthModal();
              }}
            >
              Log in to see them
            </Button>
          </div>
        )}
        <SidebarDocuments variant="popover" onNavigate={close} />
      </PopoverContent>
    </Popover>
  );
}
