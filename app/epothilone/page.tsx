import { LiveRfpActions } from '@/components/RfpLanding/LiveRfpActions';
import { loadLiveRfp } from '@/components/RfpLanding/liveRfp';
import { ActionDock } from './components/ActionDock';
import { Hero } from './components/Hero';
import { HeroSwitcher } from './components/HeroSwitcher';
import { HowToApply } from './components/HowToApply';
import { Ideas } from './components/Ideas';
import { Items } from './components/Items';
import { PictureDefs } from './components/Pictures';
import { AboutResearchHub, Faq, Footer, References, TalkToUs } from './components/Sections';
import { parseHero } from './art/heroes';
import { FUND_PANEL, PROPOSAL_GUIDE } from './data/content';
import { rfpPostId, rfpView } from './data/rfp';

/**
 * The landing page for "Epothilone B and anesthetic sensitivity", a call
 * for small independent replications of the finding that epothilone B
 * delays isoflurane anesthesia in rodents and blunts it in swimming single
 * cells. It asks a scientist to submit a two-page proposal, and anyone else
 * to add to the fund. Its look is the bright field of a light microscope,
 * with isoflurane's violet as the one accent.
 *
 * The page stands in for the RFP's own page and shares the other RFP landing
 * pages' plumbing (`components/RfpLanding`). All text is server-rendered;
 * the figures start once their scripts load. It makes the one request the
 * RFP's own page makes (`PostService.get`, on the server) and no other.
 */
export default async function EpothilonePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  // Design review: `?hero=<id>` puts one of the hero's candidate figures on
  // the page and shows the switcher between them (`/epothilone/heroes` has
  // them side by side). Production always shows the page's own.
  const review = process.env.VERCEL_ENV !== 'production' && params.hero !== undefined;
  const hero = parseHero(review ? params.hero : undefined);
  const live = await loadLiveRfp(rfpPostId(params.rfp));
  const rfp = rfpView(live?.work ?? null);
  const page = (
    <>
      <PictureDefs />
      <Hero rfp={rfp} hero={hero} />
      <Ideas />
      <Items />
      <HowToApply />
      <TalkToUs />
      <Faq />
      <AboutResearchHub />
      <References />
      <ActionDock rfp={rfp} />
      <Footer rfpHref={rfp.rfpHref} />
      {review && <HeroSwitcher current={hero} />}
    </>
  );
  if (!live) return page;
  return (
    <LiveRfpActions
      page="epothilone"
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
