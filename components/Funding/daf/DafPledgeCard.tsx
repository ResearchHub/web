'use client';

import { useState } from 'react';
import { Eye } from 'lucide-react';
import { SidePanel } from '@/components/ui/SidePanel';
import { FULL_DRAWER_HEIGHT, SwipeableDrawer } from '@/components/ui/SwipeableDrawer';
import { useIsMobile } from '@/hooks/useIsMobile';
import { useMyDafPledges } from '@/hooks/useMyDafPledges';
import type { DafPledge } from '@/types/dafPledge';
import type { ID } from '@/types/root';
import { cn } from '@/utils/styles';
import { formatCents } from './formatCents';
import { DafGrantStatusActions } from './DafGrantStatusActions';
import { DafGrantTracker } from './DafGrantTracker';

/** The tracker in the side panel, or a drawer on a phone. */
function DafPledgeTrackerPanel({
  pledge,
  onClose,
}: {
  pledge: DafPledge | null;
  onClose: () => void;
}) {
  const isMobile = useIsMobile();
  const isOpen = pledge !== null;
  const body = pledge && (
    <div className="flex min-h-full flex-1 flex-col">
      <DafGrantTracker pledge={pledge} />
      <DafGrantStatusActions
        pledge={pledge}
        onDone={onClose}
        pinIn={isMobile ? 'drawer' : 'panel'}
      />
    </div>
  );

  return isMobile ? (
    <SwipeableDrawer isOpen={isOpen} onClose={onClose} height={FULL_DRAWER_HEIGHT} showCloseButton>
      <div className="flex h-full flex-col">{body}</div>
    </SwipeableDrawer>
  ) : (
    <SidePanel isOpen={isOpen} onClose={onClose} widthClassName="w-full tablet:max-w-[440px]">
      <div className="flex min-h-full flex-col p-6">{body}</div>
    </SidePanel>
  );
}

/**
 * The signed-in donor's DAF grants on their way to this proposal. Only they
 * see it; the public total waits until Endaoment receives the money. Renders
 * nothing for anyone without one.
 */
export function DafPledgeCard({ fundraiseId, className }: { fundraiseId: ID; className?: string }) {
  const { pending } = useMyDafPledges(fundraiseId);
  const [tracked, setTracked] = useState<DafPledge | null>(null);

  if (pending.length === 0 && !tracked) return null;

  return (
    <>
      {pending.length > 0 && (
        <section
          aria-label="Your DAF gifts on their way"
          className={cn(
            'flex flex-col gap-2.5 rounded-xl border border-dashed border-indigo-200 bg-white px-4 py-3.5',
            className
          )}
        >
          <div className="flex items-center gap-1.5 text-xs text-gray-600">
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Only you can see this</span>
          </div>
          {pending.map((pledge) => (
            <button
              key={pledge.id}
              type="button"
              onClick={() => setTracked(pledge)}
              aria-label={`Track your ${formatCents(pledge.amountCents)} DAF gift`}
              className="flex items-center gap-2.5 text-left"
            >
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="text-sm font-semibold text-gray-900">
                  Your {formatCents(pledge.amountCents)} DAF gift
                </span>
                <span className="truncate text-xs text-gray-600">
                  {pledge.providerLabel} · ref {pledge.referenceCode}
                </span>
              </div>
              <span className="flex-none rounded-md bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">
                On its way
              </span>
            </button>
          ))}
          <p className="text-xs leading-relaxed text-gray-600">
            It&apos;s added to the total for everyone once Endaoment receives it.{' '}
            <button
              type="button"
              onClick={() => setTracked(pending[0])}
              className="font-medium text-primary-600 hover:text-primary-700 hover:underline"
            >
              Track it
            </button>
          </p>
        </section>
      )}
      <DafPledgeTrackerPanel pledge={tracked} onClose={() => setTracked(null)} />
    </>
  );
}
