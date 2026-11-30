import { LiveRfpActions } from '@/components/RfpLanding/LiveRfpActions';
import { loadLiveRfp } from '@/components/RfpLanding/liveRfp';
import { ActionDock } from './components/ActionDock';
import { Hero } from './components/Hero';
import { Letter } from './components/Letter';
import { AboutResearchHub, Faq, KnotsFooter, References, Seven } from './components/Sections';
import { Studies } from './components/Studies';
import { PROPOSAL_GUIDE } from './data/content';
import { FUND_PANEL, rfpPostId, rfpView } from './data/rfp';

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
  const live = await loadLiveRfp(rfpPostId(params.rfp));
  const rfp = rfpView(live?.work ?? null);
  const page = (
    <>
      <Hero rfp={rfp} />
      <Seven />
      <Studies />
      <Letter />
      <Faq />
      <AboutResearchHub />
      <References />
      <ActionDock rfp={rfp} />
      <KnotsFooter rfpHref={rfp.rfpHref} />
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
