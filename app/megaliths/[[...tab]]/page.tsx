import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { LiveRfpActions } from '@/components/RfpLanding/LiveRfpActions';
import { loadLiveRfp, menuWork } from '@/components/RfpLanding/liveRfp';
import { RfpProposalsSection } from '@/components/RfpLanding/RfpProposals';
import { rfpTabMetadata } from '@/components/RfpLanding/tabs/metadata';
import { RfpTabs } from '@/components/RfpLanding/tabs/RfpTabs';
import { RfpTabsBar } from '@/components/RfpLanding/tabs/RfpTabsBar';
import { parseRfpTab } from '@/components/RfpLanding/tabs/tabs';
import { parseHero } from '../art/heroes';
import { ActionDock } from '../components/ActionDock';
import { ApplyButton, FundButton, HowToApplyLink } from '../components/Actions';
import { Hero } from '../components/Hero';
import { HeroSwitcher } from '../components/HeroSwitcher';
import { HowToApply } from '../components/HowToApply';
import { Ideas } from '../components/Ideas';
import { Items } from '../components/Items';
import { PictureDefs } from '../components/Pictures';
import { AboutResearchHub, Faq, Footer, References, TalkToUs } from '../components/Sections';
import {
  CALL_NAME,
  DOCUMENT_NAME,
  DOCUMENT_PLURAL,
  FUND_PANEL,
  PROPOSAL_GUIDE,
} from '../data/content';
import { TABS, rfpPostId, rfpView } from '../data/rfp';

type TabParams = Promise<{ tab?: string[] }>;

/** The call uses the layout's; the other tabs are shared on their own, so they say what they are. */
export async function generateMetadata({ params }: { params: TabParams }): Promise<Metadata> {
  return rfpTabMetadata(TABS, (await params).tab, {
    name: CALL_NAME,
    image: '/megaliths/og.jpg',
  });
}

/**
 * The Athanatos Foundation's call "Cast or carved: what could decide how the
 * megaliths were made?": short public letters of intent, chiefly from the
 * humanities, for studies that might settle whether some megalithic stones
 * were cast in place rather than carved and moved. The look is a two-ink
 * risograph print; purple marks the evidence that decides.
 *
 * The page stands in for the RFP's own page and shares the other RFP landing
 * pages' plumbing (`components/RfpLanding`). All text is server-rendered;
 * the figures start once their scripts load. With the RFP loaded it is tabs
 * (`RfpTabs`): the call, the discussion, the submissions and, on phones, the
 * activity, which wider screens have docked beside the call. The funder put
 * up all the money, so the page states the funding and raises nothing, though
 * anyone may add to it. Besides the RFP post (`PostService.get`, on the
 * server) it reads the RFP's activity once per visit, and its comments when
 * the discussion first opens.
 */
export default async function MegalithsPage({
  params: tabParams,
  searchParams,
}: {
  params: TabParams;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  if (!parseRfpTab(TABS, (await tabParams).tab)) notFound();
  const params = await searchParams;
  // Design review: `?hero=<id>` puts one of the hero's candidate figures on
  // the page and shows the switcher between them. Production always shows the page's own.
  const review = process.env.VERCEL_ENV !== 'production' && params.hero !== undefined;
  const hero = parseHero(review ? params.hero : undefined);
  const live = await loadLiveRfp(rfpPostId(params.rfp));
  const rfp = rfpView(live?.work ?? null);
  const call = (
    <>
      <PictureDefs />
      <Ideas />
      <Items />
      <HowToApply />
      <TalkToUs />
      <Faq />
      <AboutResearchHub />
      <References />
      <Footer rfpHref={rfp.rfpHref} />
      {review && <HeroSwitcher current={hero} />}
    </>
  );
  // No RFP to show yet: the call on its own, whose buttons say it opens soon.
  if (!live) {
    return (
      <>
        <Hero rfp={rfp} hero={hero} />
        {call}
        <ActionDock rfp={rfp} />
      </>
    );
  }
  return (
    <LiveRfpActions
      page="megaliths"
      grant={live.grant}
      title={live.work.title}
      imageUrl={live.work.image ?? null}
      guide={PROPOSAL_GUIDE}
      fund={FUND_PANEL}
    >
      <RfpTabs
        config={TABS}
        theme="mg"
        scopeClass="megaliths"
        grantId={live.grant.id!}
        rfpDocumentId={Number(live.work.id)}
        proposalCount={rfp.proposalCount}
        proposalFaces={rfp.proposals.slice(0, 5).map((p) => ({
          name: p.applicant.name,
          avatarUrl: p.applicant.avatarUrl,
        }))}
        displayClass="mg-display"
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
            noun={{ one: DOCUMENT_NAME, many: DOCUMENT_PLURAL }}
            amountLabel="Funding"
            theme="mg"
            displayClass="mg-display"
            apply={<ApplyButton size="lg" />}
            fund={<FundButton size="lg" className="w-full" />}
          />
        }
        dock={<ActionDock rfp={rfp} />}
      />
    </LiveRfpActions>
  );
}
