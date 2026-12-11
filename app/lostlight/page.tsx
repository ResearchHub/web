import { LiveRfpActions } from '@/components/RfpLanding/LiveRfpActions';
import { loadLiveRfp } from '@/components/RfpLanding/liveRfp';
import { ActionDock } from './components/ActionDock';
import { Archive } from './components/Archive';
import { Hero } from './components/Hero';
import { HowToApply } from './components/HowToApply';
import { Ideas } from './components/Ideas';
import { Items } from './components/Items';
import { Prizes } from './components/Prizes';
import { PictureDefs } from './components/Pictures';
import { AboutResearchHub, Faq, Footer, References, TalkToUs } from './components/Sections';
import { DOCUMENT_NAME, DOCUMENT_PLURAL, FUND_PANEL, PROPOSAL_GUIDE } from './data/content';
import { rfpPostId, rfpView } from './data/rfp';
import { RfpProposalsSection } from '@/components/RfpLanding/RfpProposals';
import { ApplyButton, FundButton } from './components/Actions';

/**
 * /lostlight: Project Lost Light, the open challenge to search pre-Sputnik
 * photographic plates (any observatory but Palomar) for brief star-like
 * flashes and find out whether they are real, with three prizes for the
 * work. It asks a reader to make a submission, or to fund the search. The
 * hero is two plates of the same sky held up to the light; below it the
 * look is a glass plate on a light box, and amber marks a flash.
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
      <PictureDefs />
      <Hero rfp={rfp} />
      <Prizes />
      <Ideas />
      <Archive />
      <Items />
      <RfpProposalsSection
        rfp={rfp}
        noun={{ one: DOCUMENT_NAME, many: DOCUMENT_PLURAL }}
        theme="ll"
        displayClass="ll-display"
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
