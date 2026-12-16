'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion, MotionConfig } from 'framer-motion';
import { useUser } from '@/contexts/UserContext';
import { cn } from '@/utils/styles';
import { useHomeAnalytics } from '../homeAnalytics';
import { useOpenFunding } from '../useOpenFunding';
import {
  PITCH,
  RFP_KIND_LABEL,
  RFP_KINDS,
  PRIVACY,
  PRIVACY_LABEL,
  STEPS,
  type Privacy,
  type RfpKind,
  type Side,
} from './content';
import { EXAMPLE, SHOWN_RFPS, type ExampleId } from './examples';
import { AgentsMark } from './AgentsMark';
import { AllSteps } from './AllSteps';
import { Approved } from './Approved';
import { Ask } from './Ask';
import { Choice } from './Choice';
import { Connect } from './Connect';
import { Example } from './Example';
import { Footer } from './Footer';
import { Giving } from './Giving';
import { Header } from './Header';
import { Join, openRfps } from './Join';
import { Next } from './Next';
import { OpenNow } from './OpenNow';
import { AT_SQUARE, AT_TEXT, AT_UNDER, AT_WORD, FADE, FRAME, SQUARE_GRID, WORD } from './parts';
import { TONES, VisitorContext, type Visitor } from './side';
import { SideTabs } from './SideTabs';
import { SHAPES } from './shapes';
import { Preview } from './Preview';
import { Square } from './Square';
import { Stops } from './Stops';
import { useApproval } from './useApproval';
import { TRACK_HEIGHT, useSteps } from './useSteps';
import { useWishPrompt } from './useWishPrompt';

/** How many open RFPs a scientist's first screen lists, and the last screen shows. */
const OPEN_NOW_COUNT = 3;
const JOIN_COUNT = 4;
/** How many open RFPs a scientist's Match step can point at. */
const MATCH_COUNT = 12;

/**
 * What `/` serves a signed-out visitor: how funding works here, in one picture,
 * for a funder (blue) or a scientist (green), following a real RFP. One square
 * is the budget or the work, and it changes meaning at each step: it holds the
 * prompt, is cut in three or found among many, gets reviewed, and fills the
 * page when the visitor decides.
 */
export function VisitorHome() {
  const { user, isLoading: isUserLoading } = useUser();
  const router = useRouter();
  const analytics = useHomeAnalytics('visitor');
  const viewSent = useRef(false);
  const [side, setSide] = useState<Side>('fund');
  // A funder's pick on the Plan step: the example as an open call or as a prize.
  const [kind, setKind] = useState<RfpKind>('open');
  const [wish, setWish] = useState('');
  const [privacy, setPrivacy] = useState<Privacy>('private');
  // A real RFP under the square, pointed at on the first screen.
  const [previewId, setPreviewId] = useState<ExampleId | null>(null);
  const previewed = SHOWN_RFPS.find(({ id }) => id === previewId);
  const { page, track, step, goTo } = useSteps();
  const prompt = useWishPrompt({ side, wish, onWish: setWish });
  const { stage, blue, approved, approve, restart } = useApproval({
    step,
    field: prompt.field,
    onRestart: () => {
      setWish('');
      goTo(0);
    },
  });
  // Loaded once, for the scientist's first screen and the last one.
  const { entries, isLoading } = useOpenFunding();
  const open = useMemo(() => openRfps(entries, MATCH_COUNT), [entries]);
  // The real RFPs under the square, as the feed has them, for a funder's first screen.
  const examples = useMemo(
    () =>
      SHOWN_RFPS.flatMap(
        ({ postId }) => entries.find(({ content }) => content.id === postId) ?? []
      ),
    [entries]
  );
  const visitor = useMemo<Visitor>(
    () => ({
      side,
      tone: TONES[side],
      rfp: EXAMPLE,
      kind,
      open,
    }),
    [side, kind, open]
  );
  const { word, title, text } = STEPS[side][step];
  const shape = SHAPES[side][step];

  const switchSide = (next: Side) => {
    if (next === side) return;
    setSide(next);
    analytics.tabSwitched(next === 'fund' ? 'funders' : 'scientists');
  };

  // The page view, once a load, when it is known that no one is signed in.
  useEffect(() => {
    if (viewSent.current || isUserLoading || user) return;
    viewSent.current = true;
    analytics.landingPageViewed();
  }, [isUserLoading, user, analytics]);

  // Signing in here reloads `/`, which gives members their own homepage.
  useEffect(() => {
    if (user) router.refresh();
  }, [user, router]);

  return (
    <VisitorContext.Provider value={visitor}>
      <MotionConfig reducedMotion="user">
        <div ref={page} className="relative bg-white text-navy">
          {/* Fixed, so it stays while the page scrolls; white, so nothing shows through it. */}
          <div className="fixed inset-x-0 top-0 z-30 bg-white">
            <Header className={FRAME} />
          </div>
          <main>
            <AllSteps />
            <div ref={track} style={{ height: TRACK_HEIGHT }} className="relative">
              <Stops />
              <div ref={stage} className="sticky top-0 h-svh min-h-[640px] overflow-hidden">
                <div className={cn(FRAME, SQUARE_GRID, 'h-full')}>
                  <div
                    ref={blue}
                    className={cn('relative h-[--side] w-[--side] shrink-0', AT_SQUARE)}
                  >
                    <SideTabs onSide={switchSide} />
                    <Square step={step} onDecide={approve}>
                      <Ask prompt={prompt} wish={wish} />
                    </Square>
                    <AnimatePresence>
                      {step === 0 && side === 'fund' && previewed && (
                        <Preview
                          key={previewed.id}
                          rfp={previewed}
                          entry={examples.find(({ content }) => content.id === previewed.postId)}
                        />
                      )}
                    </AnimatePresence>
                  </div>

                  {/* Under the square; on a phone only a funder's first screen shows it here. */}
                  <div
                    className={cn(
                      step === 0 && side === 'fund' ? 'block' : 'hidden',
                      'min-h-10 right-sidebar:block',
                      AT_UNDER
                    )}
                  >
                    <Example step={step} examples={examples} onPreview={setPreviewId} />
                  </div>

                  <div className={AT_WORD}>
                    <AnimatePresence mode="wait" initial={false}>
                      {step === 0 ? (
                        <motion.div
                          key={`pitch-${side}`}
                          {...FADE}
                          // On a phone, a little more room above and below than between the rest.
                          className="flex items-center gap-3.5 py-2 tablet:gap-4 tablet:py-0 [@media(max-width:767px)_and_(max-height:720px)]:py-0 right-sidebar:flex-col right-sidebar:items-start right-sidebar:gap-5"
                        >
                          <AgentsMark
                            tone={visitor.tone}
                            className="h-10 w-10 tablet:h-12 tablet:w-12"
                          />
                          <p className="text-balance text-[15px] leading-snug tablet:text-lg right-sidebar:max-w-[13em] right-sidebar:text-2xl right-sidebar:leading-snug">
                            {PITCH[side]}
                          </p>
                        </motion.div>
                      ) : (
                        <motion.p key={word} {...FADE} className={WORD}>
                          {word}
                        </motion.p>
                      )}
                    </AnimatePresence>
                  </div>

                  <div className={AT_TEXT}>
                    <AnimatePresence mode="wait" initial={false}>
                      {step === 0 ? (
                        <motion.div key={`first-${side}`} {...FADE}>
                          {side === 'fund' ? (
                            <Giving />
                          ) : (
                            <OpenNow rfps={open.slice(0, OPEN_NOW_COUNT)} />
                          )}
                        </motion.div>
                      ) : (
                        <motion.div key={`${side}-${step}`} {...FADE} className="max-w-[21em]">
                          <h2 className="text-[17px] font-semibold leading-tight tracking-[-0.02em] tablet:text-xl">
                            {title}
                          </h2>
                          {/* On a short phone the title and the square say enough. */}
                          <p className="mt-1.5 text-pretty text-[14.5px] leading-relaxed text-navy/70 tablet:mt-2 tablet:text-base [@media(max-width:767px)_and_(max-height:720px)]:hidden">
                            {text}
                          </p>
                          {side === 'fund' && shape === 'split' && (
                            <Choice
                              label={RFP_KIND_LABEL}
                              options={RFP_KINDS}
                              value={kind}
                              onChange={setKind}
                              className="mt-4"
                            />
                          )}
                          {side === 'need_funding' && shape === 'split' && (
                            <Choice
                              label={PRIVACY_LABEL}
                              options={PRIVACY}
                              value={privacy}
                              onChange={setPrivacy}
                              className="mt-4"
                            />
                          )}
                          {side === 'need_funding' && shape === 'field' && (
                            <Connect className="mt-4" />
                          )}
                          <Example step={step} className="mt-3 right-sidebar:hidden" />
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>
                <Approved from={approved} onRestart={restart} />
                <Next step={step} onBlue={approved !== null} onNext={() => goTo(step + 1)} />
              </div>
            </div>
          </main>
          <div className="flex min-h-svh snap-start snap-always flex-col">
            <Join rfps={open.slice(0, JOIN_COUNT)} isLoading={isLoading} />
            <Footer className={cn(FRAME, 'w-full')} />
          </div>
        </div>
      </MotionConfig>
    </VisitorContext.Provider>
  );
}
