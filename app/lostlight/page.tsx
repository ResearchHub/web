import { LiveRfpActions } from '@/components/RfpLanding/LiveRfpActions';
import { loadLiveRfp } from '@/components/RfpLanding/liveRfp';
import { ActionDock } from './components/ActionDock';
import { Advisors } from './components/Advisors';
import { Archive } from './components/Archive';
import { Hero } from './components/Hero';
import { HowToApply } from './components/HowToApply';
import { Ideas } from './components/Ideas';
import { Items } from './components/Items';
import { Prizes } from './components/Prizes';
import { Rules } from './components/Rules';
import { AboutResearchHub, Faq, Footer, References, TalkToUs } from './components/Sections';
import { StarterKit } from './components/StarterKit';
import { Story } from './components/Story';
import { FUND_PANEL, PROPOSAL_GUIDE } from './data/content';
import { rfpPostId, rfpView } from './data/rfp';

/**
 * /lostlight: Project Lost Light, the open challenge to search pre-Sputnik
 * photographic plates (any observatory but Palomar) for brief star-like
 * flashes and find out whether they are real, with three prizes for the
 * work. It asks a reader to enter (with a pre-registration), or to add to
 * the prize fund. The look is a flat-vector space explainer: deep indigo
 * space, bold shapes with no outlines, and gold for a flash and for the
 * prize. Top to bottom: the hero, the night of 1950, the clues, the prizes,
 * the archives, what a team does, how to enter and the dates, the rules,
 * the starter kit, the advisors, FAQs.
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
  const page = (
    <>
      <Hero rfp={rfp} />
      <Story />
      <Ideas />
      <Prizes />
      <Archive />
      <Items />
      <HowToApply />
      <Rules />
      <StarterKit />
      <Advisors />
      <TalkToUs />
      <Faq />
      <AboutResearchHub />
      <References />
      <ActionDock rfp={rfp} />
      <Footer rfpHref={rfp.rfpHref} />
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
