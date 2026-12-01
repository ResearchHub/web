import { LiveRfpActions } from '@/components/RfpLanding/LiveRfpActions';
import { loadLiveRfp } from '@/components/RfpLanding/liveRfp';
import { parseHero } from './art/heroes';
import { ActionDock } from './components/ActionDock';
import { Archive } from './components/Archive';
import { Hero } from './components/Hero';
import { HeroSwitcher } from './components/HeroSwitcher';
import { HowToApply } from './components/HowToApply';
import { Ideas } from './components/Ideas';
import { Items } from './components/Items';
import { PictureDefs } from './components/Pictures';
import { AboutResearchHub, Faq, Footer, References, TalkToUs } from './components/Sections';
import { FUND_PANEL, PROPOSAL_GUIDE } from './data/content';
import { rfpPostId, rfpView } from './data/rfp';

/**
 * /lostlight: Project Lost Light, the open challenge to search pre-Sputnik
 * photographic plates (any observatory but Palomar) for brief star-like
 * flashes and find out whether they are real. It asks a reader to submit a
 * pre-registration, or to fund the search. The hero is the night sky before
 * satellites; below it the look is a glass plate on a light box, and amber
 * marks a flash.
 *
 * The page stands in for the RFP's own page and shares the other RFP landing
 * pages' plumbing (`components/RfpLanding`). All text is server-rendered;
 * the figures start once their scripts load. It makes the one request the
 * RFP's own page makes (`PostService.get`, on the server) and no other.
 */
export default async function LostlightPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const live = await loadLiveRfp(rfpPostId(params.rfp));
  const rfp = rfpView(live?.work ?? null);
  // The other candidate figures are for design review: `?hero=` only applies
  // with `?design=1`, which also shows the switcher.
  const design = params.design === '1';
  const hero = parseHero(design ? params.hero : undefined);
  const page = (
    <>
      <PictureDefs />
      <Hero rfp={rfp} hero={hero} />
      <Ideas />
      <Archive />
      <Items />
      <HowToApply />
      <TalkToUs />
      <Faq />
      <AboutResearchHub />
      <References />
      <ActionDock rfp={rfp} />
      <Footer rfpHref={rfp.rfpHref} />
      {design && <HeroSwitcher current={hero} />}
    </>
  );
  if (!live) return page;
  return (
    <LiveRfpActions
      page="lostlight"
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
