import { LiveRfpActions } from '@/components/RfpLanding/LiveRfpActions';
import { loadLiveRfp } from '@/components/RfpLanding/liveRfp';
import { ActionDock } from './components/ActionDock';
import { Hero } from './components/Hero';
import { HowToApply } from './components/HowToApply';
import { Ideas } from './components/Ideas';
import { Items } from './components/Items';
import { PictureDefs } from './components/Pictures';
import { AboutResearchHub, Faq, Footer, References, TalkToUs } from './components/Sections';
import { DOCUMENT_NAME, DOCUMENT_PLURAL, FUND_PANEL, PROPOSAL_GUIDE } from './data/content';
import { rfpPostId, rfpView } from './data/rfp';
import { RfpProposalsSection } from '@/components/RfpLanding/RfpProposals';
import { ApplyButton, FundButton } from './components/Actions';

/**
 * The landing page for a call on longevity: research that could extend
 * healthy human life past today's limits. No RFP exists for it yet, so it
 * shows "Opening soon"; it asks a reader to propose a study or to fund the
 * research once the call opens. Its look is an engineer's blueprint:
 * cyanotype blue, white line, and a warm accent that means renewed. In the
 * hero a figure climbs a stair of years that keeps gaining steps.
 *
 * The page stands in for the RFP's own page and shares the other RFP landing
 * pages' plumbing (`components/RfpLanding`). All text is server-rendered;
 * the figures start once their scripts load. It makes the one request the
 * RFP's own page makes (`PostService.get`, on the server) and no other.
 */
export default async function LongevityPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const live = await loadLiveRfp(rfpPostId(params.rfp));
  const rfp = rfpView(live?.work ?? null);
  const page = (
    <>
      <PictureDefs />
      <Hero rfp={rfp} />
      <Ideas />
      <Items />
      <RfpProposalsSection
        rfp={rfp}
        noun={{ one: DOCUMENT_NAME, many: DOCUMENT_PLURAL }}
        theme="lv"
        displayClass="lv-display"
        apply={<ApplyButton size="lg" />}
        fund={<FundButton size="lg" className="w-full" />}
      />
      <HowToApply />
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
      page="longevity"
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
