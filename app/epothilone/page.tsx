import { LiveRfpActions } from '@/components/RfpLanding/LiveRfpActions';
import { loadLiveRfp } from '@/components/RfpLanding/liveRfp';
import { ActionDock } from './components/ActionDock';
import { Hero } from './components/Hero';
import { HowToApply } from './components/HowToApply';
import { Ideas } from './components/Ideas';
import { Items } from './components/Items';
import { PictureDefs } from './components/Pictures';
import {
  AboutResearchHub,
  Details,
  Faq,
  Footer,
  References,
  TalkToUs,
} from './components/Sections';
import { DOCUMENT_NAME, DOCUMENT_PLURAL, FUND_PANEL, PROPOSAL_GUIDE } from './data/content';
import { rfpPostId, rfpView } from './data/rfp';
import { RfpProposalsSection } from '@/components/RfpLanding/RfpProposals';
import { ApplyButton, FundButton } from './components/Actions';

/**
 * The landing page for "Epothilone B and anesthetic sensitivity", a call
 * for small independent replications of the finding that epothilone B
 * delays isoflurane anesthesia in rodents and blunts it in swimming single
 * cells. It asks a scientist to submit a two-page proposal, and anyone else
 * to add to the fund. Its look is a journal's figure page on pale sage,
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
        theme="eb"
        displayClass="eb-display"
        apply={<ApplyButton size="lg" />}
        fund={<FundButton size="lg" className="w-full" />}
      />
      <HowToApply />
      <TalkToUs />
      <Details />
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
