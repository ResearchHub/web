import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { LiveRfpActions } from '@/components/RfpLanding/LiveRfpActions';
import { loadLiveRfp, menuWork } from '@/components/RfpLanding/liveRfp';
import { RfpProposalsSection } from '@/components/RfpLanding/RfpProposals';
import { rfpTabMetadata } from '@/components/RfpLanding/tabs/metadata';
import { RfpTabs } from '@/components/RfpLanding/tabs/RfpTabs';
import { RfpTabsBar } from '@/components/RfpLanding/tabs/RfpTabsBar';
import { parseRfpTab } from '@/components/RfpLanding/tabs/tabs';
import { ActionDock } from '../components/ActionDock';
import { HowToApplyLink, WriteLetterButton } from '../components/Actions';
import { CallDetails } from '../components/CallDetails';
import { Hero } from '../components/Hero';
import { HeroSwitcher } from '../components/HeroSwitcher';
import { Letter } from '../components/Letter';
import { Research } from '../components/Research';
import { Runaway } from '../components/Runaway';
import { AboutResearchHub, Faq, KnotsFooter, References, Seven } from '../components/Sections';
import { Studies } from '../components/Studies';
import { parseHero } from '../art/heroes';
import { parseSeven } from '../art/seven';
import { PROPOSAL_GUIDE } from '../data/content';
import { FUND_PANEL, PROPOSALS_THEME, TABS, TABS_THEME, rfpPostId, rfpView } from '../data/rfp';

type TabParams = Promise<{ tab?: string[] }>;

/** The call uses the layout's; the other tabs are shared on their own, so they say what they are. */
export async function generateMetadata({ params }: { params: TabParams }): Promise<Metadata> {
  return rfpTabMetadata(TABS, (await params).tab, {
    name: 'Knots of Existence',
    image: '/knots/og.jpg',
  });
}

/**
 * The landing page for the Knots of Existence request for proposals: an open
 * call for letters of intent on what one kind of knot in the body is. One
 * funder pays for the studies, so the page's main action is to write a
 * letter. It is built like /consciousness and /audit and shares their
 * plumbing (`components/RfpLanding`), in a style of its own: a thermal
 * camera's view of tissue, cool where something holds and warm where it has
 * let go. All text is server-rendered; the figures start once their scripts
 * load.
 *
 * With the RFP loaded it is tabs (`RfpTabs`), dark throughout: the call, the
 * discussion, the submissions and, on phones, the activity, which wider screens
 * have docked beside the call. Besides the RFP post (`PostService.get`, on
 * the server) it reads the RFP's activity once per visit, and its comments
 * when the discussion first opens.
 */
export default async function KnotsPage({
  params: tabParams,
  searchParams,
}: {
  params: TabParams;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  if (!parseRfpTab(TABS, (await tabParams).tab)) notFound();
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
  const call = (
    <>
      <Research />
      <Seven variant={seven} review={reviewSeven} />
      <Studies />
      <Runaway />
      <Letter />
      <CallDetails rfpHref={rfp.rfpHref} />
      <Faq />
      <AboutResearchHub />
      <References />
      <KnotsFooter rfpHref={rfp.rfpHref} />
    </>
  );
  // No RFP to show yet: the call on its own, whose buttons say it opens soon.
  if (!live) {
    return (
      <>
        <Hero rfp={rfp} hero={hero} />
        {call}
        <ActionDock rfp={rfp} />
        {design && <HeroSwitcher current={hero} />}
      </>
    );
  }
  return (
    <LiveRfpActions
      page="knots"
      grant={live.grant}
      title={live.work.title}
      imageUrl={live.work.image ?? null}
      guide={PROPOSAL_GUIDE}
      fund={FUND_PANEL}
    >
      <RfpTabs
        config={TABS}
        theme={TABS_THEME}
        scopeClass="knots"
        dark
        grantId={live.grant.id!}
        rfpDocumentId={Number(live.work.id)}
        proposalCount={rfp.proposalCount}
        proposalFaces={rfp.proposals.slice(0, 5).map((p) => ({
          name: p.applicant.name,
          avatarUrl: p.applicant.avatarUrl,
        }))}
        displayClass="k-serif"
        bar={
          <RfpTabsBar
            title={live.work.title}
            work={menuWork(live.work)}
            rfpHref={rfp.rfpHref}
            callLink={<HowToApplyLink placement="hero" className="whitespace-nowrap" />}
          />
        }
        hero={<Hero rfp={rfp} hero={hero} underTabs />}
        call={call}
        proposals={
          <RfpProposalsSection
            asTab
            rfp={rfp}
            noun={{ one: 'letter', many: 'letters' }}
            theme={PROPOSALS_THEME}
            displayClass="k-serif"
            apply={<WriteLetterButton size="lg" />}
            pool={false}
          />
        }
        dock={<ActionDock rfp={rfp} />}
      />
      {design && <HeroSwitcher current={hero} />}
    </LiveRfpActions>
  );
}
