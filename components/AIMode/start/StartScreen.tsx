'use client';

import { useId, useState, type ReactNode } from 'react';
import type { FundingIntent } from '@/components/Funding/fundingDirection';
import { ConciergeCard } from './ConciergeCard';
import { HowItWorksCard, HowItWorksSteps } from './HowItWorks';
import { StartSideSwitch } from './StartSideSwitch';
import { VisibilityNote } from './VisibilityNote';

interface StartScreenProps {
  /**
   * Which side of the money the draft is on. The door the user came through
   * names one, and the headline switches it: the composer's words, colour and
   * chips, and what is under it, follow.
   */
  readonly intent: FundingIntent;
  readonly onIntentChange: (intent: FundingIntent) => void;
  /** A draft is on its way: the side is settled. */
  readonly locked: boolean;
  /**
   * The composer, whose first message creates the draft. For a researcher it
   * carries the profile and RFP chips in its toolbar.
   */
  readonly composer: ReactNode;
  /** Examples to send, under the composer. */
  readonly presets?: ReactNode;
  /**
   * What the RFP a researcher is applying to expects, under the composer,
   * when it has no room beside the chat. The RFP itself is named once, in
   * the composer's chip.
   */
  readonly guide?: ReactNode;
}

/**
 * The screen that starts a new draft: say what research you want to fund, or
 * what you need funding to study. The headline is the switch between the two,
 * and the box under it is the homepage's prompt with everything a chat takes.
 * It hangs from the top rather than sitting in the middle, so switching never
 * moves it. One column; the document appears beside the chat once it exists.
 */
export function StartScreen({
  intent,
  onIntentChange,
  locked,
  composer,
  presets,
  guide,
}: StartScreenProps) {
  return (
    <div className="mx-auto w-full max-w-[680px] pt-2 tablet:!pt-[calc(12vh-1.25rem)]">
      <h2 className="sr-only">Start an RFP or a proposal</h2>
      <StartSideSwitch value={intent} onChange={onIntentChange} disabled={locked} />

      {/* The composer brings 12px of its own on either side and under it. */}
      <div className="-mx-3 mt-[18px] tablet:!mt-[26px]">{composer}</div>

      {/* Under the box, a funder can pick an example or talk it through
          instead; a researcher hears who will see the proposal. */}
      {intent === 'fund' ? (
        <>
          {presets && <div className="mt-2">{presets}</div>}
          <FunderCards />
        </>
      ) : (
        <>
          <VisibilityNote className="mt-1" />
          {guide && <div className="mt-5">{guide}</div>}
        </>
      )}
    </div>
  );
}

/**
 * A funder's pair under the composer: talk it through with a person, or see
 * how it works, which opens the steps beneath both.
 */
function FunderCards() {
  const [open, setOpen] = useState(false);
  const stepsId = useId();
  return (
    <div className="mt-6 flex flex-col gap-3">
      <div className="grid grid-cols-1 gap-3 tablet:grid-cols-2">
        <ConciergeCard />
        <HowItWorksCard
          expanded={open}
          onToggle={() => setOpen((value) => !value)}
          controls={stepsId}
        />
      </div>
      {open && <HowItWorksSteps id={stepsId} />}
    </div>
  );
}
