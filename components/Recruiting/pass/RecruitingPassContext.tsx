'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useRouter } from 'next/navigation';
import { UpgradeDialog } from '@/components/modals/Recruiting/UpgradeDialog';
import { takeBeforeCheckout, useRecruitingPlan } from '@/hooks/useRecruitingPass';
import { useResearchAI } from '@/hooks/useResearchAI';
import type { RecruitingPlan } from '@/types/recruiting';
import { PASS_OUTCOME_MANAGED, PASS_OUTCOME_PARAM } from './returnPath';

/** What the page says after coming back from Stripe. */
export type PassReturnNote =
  | { readonly kind: 'cancelled' }
  /** Paid; the pass has not shown in `access/` yet. */
  | { readonly kind: 'activating' }
  | { readonly kind: 'active'; readonly expiresAt: string }
  /** Paid, and the pass still had not shown after the re-checks. */
  | { readonly kind: 'slow' };

interface RecruitingPassValue {
  /** Null until `access/` has answered. */
  readonly plan: RecruitingPlan | null;
  /** A payment came back but its pass has not shown yet. */
  readonly activating: boolean;
  readonly returnNote: PassReturnNote | null;
  readonly dismissReturnNote: () => void;
  /** Opens the dialog that explains the pass and starts its checkout. */
  readonly openUpgrade: () => void;
  /** That dialog is open (Escape is its own then). */
  readonly upgradeOpen: boolean;
  /** Asks `access/` again (after the server refused a pass feature, say). */
  readonly recheckPlan: () => Promise<RecruitingPlan | null>;
}

const PassContext = createContext<RecruitingPassValue>({
  plan: null,
  activating: false,
  returnNote: null,
  dismissReturnNote: () => {},
  openUpgrade: () => {},
  upgradeOpen: false,
  recheckPlan: async () => null,
});

/** The tool's plan and pass, for the top bar, the limit notice and the person panel. */
export const useRecruitingPass = (): RecruitingPassValue => useContext(PassContext);

/**
 * Re-checks after a payment, about 20 seconds in all: the pass is granted by
 * Stripe's webhook, which can land a little after the user is back.
 */
const RECHECK_DELAYS_MS = [0, 2000, 3000, 4000, 5000, 6000] as const;

/** The same after the billing page: what changed there also arrives by webhook. */
const MANAGED_RECHECK_DELAYS_MS = [2000, 4000] as const;

/** The pass shows: it has an end in the future that differs from the one before checkout. */
function passArrived(plan: RecruitingPlan | null, before: string | null | undefined): boolean {
  const expiresAt = plan?.passExpiresAt;
  if (expiresAt == null || expiresAt === before) return false;
  const end = Date.parse(expiresAt);
  return Number.isNaN(end) || end > Date.now();
}

/**
 * Holds the plan (one `access/` request when the tool mounts), the single
 * upgrade dialog, and the return from Stripe's checkout (`?pass=success` or
 * `?pass=cancelled`) or billing page (`?pass=managed`), removed from the URL
 * without a history entry.
 */
export function RecruitingPassProvider({ children }: { readonly children: ReactNode }) {
  const router = useRouter();
  const { plan, recheck } = useRecruitingPlan();
  const { refreshBudget } = useResearchAI(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [returnNote, setReturnNote] = useState<PassReturnNote | null>(null);
  // Set when a payment came back: the pass's end before it (see takeBeforeCheckout).
  const [awaiting, setAwaiting] = useState<{ before: string | null | undefined } | null>(null);
  const [managed, setManaged] = useState(false);

  // ---- coming back from Stripe ----
  const handledRef = useRef(false);
  useEffect(() => {
    if (handledRef.current) return;
    handledRef.current = true;
    const params = new URLSearchParams(window.location.search);
    const outcome = params.get(PASS_OUTCOME_PARAM);
    if (outcome !== 'success' && outcome !== 'cancelled' && outcome !== PASS_OUTCOME_MANAGED) {
      return;
    }
    params.delete(PASS_OUTCOME_PARAM);
    const query = params.toString();
    router.replace(
      `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`,
      {
        scroll: false,
      }
    );
    if (outcome === PASS_OUTCOME_MANAGED) {
      setManaged(true);
      return;
    }
    const before = takeBeforeCheckout();
    if (outcome === 'cancelled') {
      setReturnNote({ kind: 'cancelled' });
      return;
    }
    setReturnNote({ kind: 'activating' });
    setAwaiting({ before });
  }, [router]);

  useEffect(() => {
    if (awaiting == null) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const wait = (ms: number) =>
      new Promise<void>((resolve) => {
        timer = setTimeout(resolve, ms);
      });
    void (async () => {
      for (const delay of RECHECK_DELAYS_MS) {
        if (delay > 0) await wait(delay);
        if (cancelled) return;
        // The first joins the mount's own request.
        const current = await recheck();
        if (cancelled) return;
        if (passArrived(current, awaiting.before) && current?.passExpiresAt) {
          setReturnNote({ kind: 'active', expiresAt: current.passExpiresAt });
          setAwaiting(null);
          // The larger allowance: the composer's budget reads it from here.
          void refreshBudget(true);
          return;
        }
      }
      if (cancelled) return;
      setReturnNote((note) => (note?.kind === 'activating' ? { kind: 'slow' } : note));
      setAwaiting(null);
    })();
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [awaiting, recheck, refreshBudget]);

  useEffect(() => {
    if (!managed) return;
    let cancelled = false;
    let budgetRead = false;
    const check = async () => {
      const current = await recheck();
      if (cancelled || budgetRead || !current?.extended) return;
      // Paying there may have restored the larger allowance after the page read it.
      budgetRead = true;
      void refreshBudget(true);
    };
    let elapsed = 0;
    const timers = MANAGED_RECHECK_DELAYS_MS.map((delay) => {
      elapsed += delay;
      return setTimeout(() => void check(), elapsed);
    });
    return () => {
      cancelled = true;
      timers.forEach(clearTimeout);
    };
  }, [managed, recheck, refreshBudget]);

  const dismissReturnNote = useCallback(() => setReturnNote(null), []);
  const openUpgrade = useCallback(() => setDialogOpen(true), []);
  const closeUpgrade = useCallback(() => setDialogOpen(false), []);
  const recheckOutdated = useCallback(() => {
    void recheck().then((current) => {
      if (current?.extended) void refreshBudget(true);
    });
  }, [recheck, refreshBudget]);

  const activating = returnNote?.kind === 'activating' || returnNote?.kind === 'slow';

  const value = useMemo<RecruitingPassValue>(
    () => ({
      plan,
      activating,
      returnNote,
      dismissReturnNote,
      openUpgrade,
      upgradeOpen: dialogOpen,
      recheckPlan: recheck,
    }),
    [plan, activating, returnNote, dismissReturnNote, openUpgrade, dialogOpen, recheck]
  );

  return (
    <PassContext.Provider value={value}>
      {children}
      <UpgradeDialog
        isOpen={dialogOpen}
        onClose={closeUpgrade}
        plan={plan}
        activating={activating}
        onPlanOutdated={recheckOutdated}
      />
    </PassContext.Provider>
  );
}
