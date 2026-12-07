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
import { DOCUMENT_NAME, DOCUMENT_PLURAL, FUND_PANEL, PROPOSAL_GUIDE } from './data/content';
import { rfpPostId, rfpView } from './data/rfp';
import { RfpProposalsSection } from '@/components/RfpLanding/RfpProposals';
import { ApplyButton, FundButton } from './components/Actions';

/**
 * The landing page for a call to map the whole brain of the Etruscan shrew,
 * wire by wire: the first such map of a mammal. It asks a reader to submit a
 * proposal for one step of the map or all of it, or to fund it. There is no
 * RFP post yet, so its box says "Opening soon". The look is a connectomics
 * render: fine pale wires on blue-black, magenta for what has been traced.
 *
 * The page stands in for the RFP's own page and shares the other RFP landing
 * pages' plumbing (`components/RfpLanding`). All text is server-rendered;
 * the figures start once their scripts load. It makes the one request the
 * RFP's own page makes (`PostService.get`, on the server) and no other.
 */
export default async function ConnectomePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  // Design review: `?hero=<id>` puts one of the hero's candidate figures on
  // the page and shows the switcher between them (`/connectome/heroes` has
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
      <RfpProposalsSection
        rfp={rfp}
        noun={{ one: DOCUMENT_NAME, many: DOCUMENT_PLURAL }}
        theme="cn"
        displayClass="cn-display"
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
      {review && <HeroSwitcher current={hero} />}
    </>
  );
  if (!live) return page;
  return (
    <LiveRfpActions
      page="connectome"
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
