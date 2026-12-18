'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'framer-motion';
import { useUser } from '@/contexts/UserContext';
import { cn } from '@/utils/styles';
import { HomeAudienceContext, useHomeAnalytics } from '../homeAnalytics';
import { SiteFooter } from '@/app/layouts/components/SiteFooter';
import { FundedWall } from '../FundedWall';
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
import { EXAMPLE, SHOWN_RFPS } from './examples';
import { AgentsMark } from './AgentsMark';
import { AllSteps } from './AllSteps';
import { Ask } from './Ask';
import { CallsPhone } from './CallsPhone';
import { Choice } from './Choice';
import { Example } from './Example';
import { DraftChoices } from './DraftChoices';
import { Giving } from './Giving';
import { Header } from './Header';
import { Join, openRfps } from './Join';
import { Next } from './Next';
import { AT_SQUARE, AT_TEXT, AT_UNDER, AT_WORD, FADE, FRAME, SQUARE_GRID, WORD } from './parts';
import { TONES, VisitorContext, type Visitor } from './side';
import { SideTabs } from './SideTabs';
import { SHAPES } from './shapes';
import { Preview } from './Preview';
import { Rail } from './Rail';
import { RailPreview } from './RailPreview';
import { toRailRfp, type RailRfp } from './railRfps';
import { Square } from './Square';
import { Stops } from './Stops';
import { useCallsLook } from './useCallsLook';
import { TRACK_HEIGHT, useSteps } from './useSteps';
import { useWishPrompt } from './useWishPrompt';

/** How many open RFPs the first screen's rail lists (a phone, two), and the last screen shows. */
const RAIL_COUNT = 3;
const JOIN_COUNT = 4;
/** How many open RFPs a scientist's Match step can point at. */
const MATCH_COUNT = 12;

/**
 * The Square, at `/start`: how funding works here, in one picture,
 * for a funder (blue) or a scientist (green), following a real RFP. One square
 * is the budget or the work, and it changes meaning at each step: it holds the
 * prompt, is cut in three or found among many, and gets reviewed. Open RFPs
 * to add to or apply to come after, then the scientists funded so far.
 */
function Page() {
  const { user, isLoading: isUserLoading } = useUser();
  const analytics = useHomeAnalytics();
  const viewSent = useRef(false);
  const [side, setSide] = useState<Side>('fund');
  // A funder's pick on the Plan step: the example as an open call or as a prize.
  const [kind, setKind] = useState<RfpKind>('open');
  const [wish, setWish] = useState('');
  // A scientist's choices in the square, sent with their sentence.
  const [privacy, setPrivacy] = useState<Privacy>('private');
  const [connectOrcid, setConnectOrcid] = useState(false);
  const { page, track, step, goTo } = useSteps();
  const prompt = useWishPrompt({
    side,
    wish,
    onWish: setWish,
    choices: { isPublic: privacy === 'public', connectOrcid },
  });
  // Loaded once, for the first screen's rail, a scientist's Match step and the last screen.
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
  // The first screen's rail: the open RFPs with the most money.
  const rail = useMemo(() => open.slice(0, RAIL_COUNT).map(toRailRfp), [open]);
  // The real RFP the steps follow, drawn as the rail draws one.
  const real = useMemo(() => {
    const entry = examples.find(({ content }) => content.id === EXAMPLE.postId);
    return entry ? toRailRfp(entry) : null;
  }, [examples]);
  // For review: how a phone shows the open calls, by `?calls=`.
  const calls = useCallsLook();
  // One on the rail pointed at: the square shows it.
  const [pointed, setPointed] = useState<RailRfp | null>(null);
  const pointedRfp = pointed?.example
    ? SHOWN_RFPS.find(({ id }) => id === pointed.example)
    : undefined;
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

  // The other side starts from its own first screen.
  const switchSide = (next: Side) => {
    if (next === side) return;
    setSide(next);
    if (window.scrollY > 0) goTo(0);
    analytics.tabSwitched(next === 'fund' ? 'funders' : 'scientists');
  };

  // The page view, once a load, when it is known that no one is signed in.
  useEffect(() => {
    if (viewSent.current || isUserLoading || user) return;
    viewSent.current = true;
    analytics.landingPageViewed();
  }, [isUserLoading, user, analytics]);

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
              <div className="sticky top-0 h-svh min-h-[640px] overflow-hidden">
                <div className={cn(FRAME, SQUARE_GRID, 'h-full')}>
                  <div
                    // Sized by its shorter side: what is in it, and the preview over it, scale with that.
                    className={cn(
                      'relative h-[--side] w-[--wide] shrink-0 [container-type:size]',
                      AT_SQUARE
                    )}
                  >
                    {/* For now the floating switch on every screen, the first included. */}
                    <SideTabs onSide={switchSide} lifted />
                    <Square step={step}>
                      <Ask
                        prompt={prompt}
                        wish={wish}
                        choices={
                          side === 'need_funding' && (
                            <DraftChoices
                              connectOrcid={connectOrcid}
                              onConnectOrcid={setConnectOrcid}
                              privacy={privacy}
                              onPrivacy={setPrivacy}
                            />
                          )
                        }
                        after={side === 'fund' && <Giving />}
                      />
                    </Square>
                    <AnimatePresence>
                      {step === 0 &&
                        pointed &&
                        (pointedRfp ? (
                          <Preview
                            key={pointed.key}
                            rfp={pointedRfp}
                            entry={examples.find(({ content }) => content.id === pointedRfp.postId)}
                          />
                        ) : (
                          <RailPreview key={pointed.key} rfp={pointed} />
                        ))}
                    </AnimatePresence>
                  </div>

                  {/* Under the square: on the first screen, the rail on a phone or an upright tablet. */}
                  <div
                    className={cn(
                      step === 0
                        ? 'block [@media(min-width:768px)_and_(max-width:1099px)_and_(orientation:landscape)]:hidden'
                        : 'hidden',
                      'min-h-10 right-sidebar:block',
                      AT_UNDER
                    )}
                  >
                    {step === 0 &&
                      (calls === 'now' ? (
                        <Rail rfps={rail} onPreview={setPointed} className="right-sidebar:hidden" />
                      ) : (
                        <>
                          <CallsPhone look={calls} rfps={rail} className="tablet:hidden" />
                          <Rail
                            rfps={rail}
                            onPreview={setPointed}
                            className="hidden tablet:block right-sidebar:hidden"
                          />
                        </>
                      ))}
                  </div>

                  <div
                    className={cn(
                      AT_WORD,
                      // On a landscape tablet the pitch starts level with the square's top, clear of the rail under it.
                      step === 0 &&
                        '[@media(min-width:768px)_and_(max-width:1099px)_and_(orientation:landscape)]:self-start'
                    )}
                  >
                    <AnimatePresence mode="wait" initial={false}>
                      {step === 0 ? (
                        <motion.div key={`pitch-${side}`} {...FADE}>
                          <div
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
                          </div>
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
                          <Rail
                            rfps={rail}
                            onPreview={setPointed}
                            className="hidden [@media(min-width:768px)_and_(max-width:1099px)_and_(orientation:landscape)]:block right-sidebar:block"
                          />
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
                          <Example
                            step={step}
                            rfp={real}
                            className="mt-5 [@media(max-width:767px)_and_(max-height:720px)]:mt-3 right-sidebar:mt-8"
                          />
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>
                <Next step={step} onNext={() => goTo(step + 1)} />
              </div>
            </div>
          </main>
          <div className="flex min-h-svh snap-start snap-always flex-col">
            <Join rfps={open.slice(0, JOIN_COUNT)} isLoading={isLoading} />
            <section
              aria-labelledby="funded-people"
              className={cn(FRAME, 'w-full py-16 tablet:py-24')}
            >
              <h2
                id="funded-people"
                className="text-[32px] font-semibold leading-none tracking-[-0.04em] tablet:text-[44px]"
              >
                The scientists we fund.
              </h2>
              <p className="mt-4 text-lg leading-snug text-navy/70">
                At universities and institutes around the world.
              </p>
              <FundedWall className="mt-12" />
            </section>
            <SiteFooter />
          </div>
        </div>
      </MotionConfig>
    </VisitorContext.Provider>
  );
}

/** The Square, its events tagged `start` so they are told apart from the homepage's. */
export function VisitorHome() {
  return (
    <HomeAudienceContext.Provider value="start">
      <Page />
    </HomeAudienceContext.Provider>
  );
}
