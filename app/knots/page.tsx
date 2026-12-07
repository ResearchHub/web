import { LiveRfpActions } from '@/components/RfpLanding/LiveRfpActions';
import { loadLiveRfp } from '@/components/RfpLanding/liveRfp';
import { RfpProposals } from '@/components/RfpLanding/Proposals';
import { ActionDock } from './components/ActionDock';
import { CallDetails } from './components/CallDetails';
import { Hero } from './components/Hero';
import { HeroSwitcher } from './components/HeroSwitcher';
import { Letter } from './components/Letter';
import { Research } from './components/Research';
import { Runaway } from './components/Runaway';
import { AboutResearchHub, Faq, KnotsFooter, References, Seven } from './components/Sections';
import { Studies } from './components/Studies';
import { parseHero } from './art/heroes';
import { parseSeven } from './art/seven';
import { PROPOSAL_GUIDE } from './data/content';
import { FUND_PANEL, rfpPostId, rfpView } from './data/rfp';

/** The proposals section in the page's thermal colours. */
const KNOTS_THEME = {
  text: 'var(--k-text)',
  'text-rgb': 'var(--k-text-rgb)',
  soft: 'var(--k-soft)',
  mute: 'var(--k-mute)',
  line: 'var(--k-line)',
  'line-2': 'var(--k-line-2)',
  accent: 'var(--k-amber)',
  'ground-2': 'var(--k-night-2)',
};

/**
 * The landing page for the Knots of Existence request for proposals: an open
 * call for letters of intent on what one kind of knot in the body is. One
 * funder pays for the studies, so the page has a single action (write a
 * letter) and no pool. It is built like /consciousness and /audit and shares
 * their plumbing (`components/RfpLanding`), in a style of its own: a thermal
 * camera's view of tissue, cool where something holds and warm where it has
 * let go. All text is server-rendered; the figures start once their scripts
 * load.
 */
export default async function KnotsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  // The hero is the thermogram. The other candidate figures are for design
  // review, so `?hero=` only applies with `?design=1`, which also shows the
  // switcher (all of them side by side are at /knots/heroes).
  const design = params.design === '1';
  const hero = parseHero(design ? params.hero : undefined);
  // The seven explanations have candidate figures too: `?seven=<id>` shows
  // one, with a switcher between them in the section itself.
  const reviewSeven = params.seven !== undefined;
  const seven = parseSeven(params.seven);
  const live = await loadLiveRfp(rfpPostId(params.rfp));
  const rfp = rfpView(live?.work ?? null);
  const page = (
    <>
      <Hero rfp={rfp} hero={hero} />
      {rfp.grantId != null && (
        <RfpProposals
          grantId={rfp.grantId}
          rfpHref={rfp.rfpHref}
          noun={{ one: 'letter', many: 'letters' }}
          theme={KNOTS_THEME}
          displayClass="k-serif"
        />
      )}
      <Research />
      <Seven variant={seven} review={reviewSeven} />
      <Studies />
      <Runaway />
      <Letter />
      <CallDetails rfpHref={rfp.rfpHref} />
      <Faq />
      <AboutResearchHub />
      <References />
      <ActionDock rfp={rfp} />
      <KnotsFooter rfpHref={rfp.rfpHref} />
      {design && <HeroSwitcher current={hero} />}
    </>
  );
  if (!live) return page;
  return (
    <LiveRfpActions
      page="knots"
      grant={live.grant}
      title={live.work.title}
      imageUrl={live.work.image ?? null}
      guide={PROPOSAL_GUIDE}
      fund={FUND_PANEL}
    >
      {page}
    </LiveRfpActions>
  );
}
