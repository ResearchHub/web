'use client';

import { useState } from 'react';
import { FileText, Plus } from 'lucide-react';
import { useFundingIntent } from '@/components/AIMode/start/useFundingIntent';
import type { FundingIntent } from '@/components/Funding/fundingDirection';
import { FundingSideSwitch } from '@/components/Funding/FundingSideSwitch';
import { useBlankDraft } from '@/components/Funding/useBlankDraft';
import { HomeAudienceContext, useHomeAnalytics } from '@/components/Home/homeAnalytics';
import { HomePromptBox } from '@/components/Home/HomePromptBox';
import { usePromptDraft } from '@/components/Home/usePromptDraft';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/Popover';
import { PHONE_PANEL, PhoneScrim } from '@/components/ui/form/BaseMenu';
import { cn } from '@/utils/styles';
import { BAR_ICON_BUTTON } from './topnav/TopNavIcons';

/**
 * The top bar's + beside its other icons, to publish: a panel under it with
 * the homepage's prompt, and a switch above for which side of the money it is
 * for (an RFP or a proposal), starting on the one last used. Draft opens the
 * workspace on what was typed; until then the page under the panel stays put.
 * "Start with a blank page" goes straight to an empty document instead. On
 * phones it opens like Explore and the avatar menu: a grey panel over the
 * dimmed page, with the box in white.
 */
export function PublishPopover() {
  const [open, setOpen] = useState(false);
  const [side, setSide] = useFundingIntent();
  // Kept here, so closing the panel loses nothing typed.
  const draft = usePromptDraft();
  const { startBlank, starting, canStart } = useBlankDraft();
  const analytics = useHomeAnalytics('top_bar');

  const pickSide = (next: FundingIntent) => {
    if (next === side) return;
    setSide(next);
    analytics.tabSwitched(next === 'fund' ? 'funders' : 'scientists');
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label="Publish"
          title="Publish"
          className={cn(BAR_ICON_BUTTON, 'data-[state=open]:bg-gray-100')}
        >
          <Plus className="h-[22px] w-[22px]" aria-hidden="true" />
        </button>
      </PopoverTrigger>
      {open && <PhoneScrim zIndex={9980} catchTaps />}
      <PopoverContent
        align="end"
        aria-label="Start an RFP or a proposal"
        onEscapeKeyDown={leaveEscapeToDialog}
        className={cn(
          PHONE_PANEL,
          // Under the dialogs its box opens (z-[9999]), over the rest of the page.
          'z-[9990] max-h-[var(--radix-popover-content-available-height)] overflow-y-auto',
          'tablet:!w-[560px] tablet:!rounded-2xl tablet:!p-3 tablet:!shadow-xl'
        )}
      >
        <FundingSideSwitch value={side} onChange={pickSide} />
        <div className="mt-2 tablet:!mt-3">
          <HomeAudienceContext.Provider value="top_bar">
            <HomePromptBox side={side} draft={draft} stacked autoFocus />
          </HomeAudienceContext.Provider>
        </div>
        <button
          type="button"
          onClick={() => startBlank(side, side === 'need_funding' ? draft.grant?.id : undefined)}
          disabled={!canStart}
          className="-mb-1 ml-1.5 mt-1 inline-flex h-11 items-center gap-1.5 text-sm font-medium text-gray-700 transition-colors hover:text-gray-900 disabled:cursor-wait disabled:opacity-60 tablet:!mt-2 tablet:!h-9"
        >
          <FileText className="h-4 w-4 text-gray-500" aria-hidden="true" />
          {starting ? 'Starting a blank page…' : 'Start with a blank page'}
        </button>
      </PopoverContent>
    </Popover>
  );
}

/**
 * Escape while a dialog the box opened (an RFP to answer, the researcher
 * profile) is over the panel. Radix doesn't know those dialogs, so it would
 * close the panel under them; the key is the dialog's, which listens for it
 * on the window.
 */
function leaveEscapeToDialog(event: KeyboardEvent) {
  if (!document.querySelector('[role="dialog"][aria-modal="true"]')) return;
  event.preventDefault();
  window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
}
