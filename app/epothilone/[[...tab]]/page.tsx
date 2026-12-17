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
import { ApplyButton, FundButton, HowToApplyLink } from '../components/Actions';
import { Hero } from '../components/Hero';
import { HowToApply } from '../components/HowToApply';
import { Ideas } from '../components/Ideas';
import { Items } from '../components/Items';
import { PictureDefs } from '../components/Pictures';
import {
  AboutResearchHub,
  Details,
  Faq,
  Footer,
  References,
  TalkToUs,
} from '../components/Sections';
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
    image: '/epothilone/og.jpg',
  });
}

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
 * the figures start once their scripts load. With the RFP loaded it is tabs
 * (`RfpTabs`): the call, the discussion, the proposals and, on phones, the
 * activity, which wider screens have docked beside the call. Besides the RFP
 * post (`PostService.get`, on the server) it reads the RFP's activity once
 * per visit, and its comments when the discussion first opens.
 */
export default async function EpothilonePage({
  params: tabParams,
  searchParams,
}: {
  params: TabParams;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  if (!parseRfpTab(TABS, (await tabParams).tab)) notFound();
  const params = await searchParams;
  const live = await loadLiveRfp(rfpPostId(params.rfp));
  const rfp = rfpView(live?.work ?? null);
  const call = (
    <>
      <PictureDefs />
      <Ideas />
      <Items />
      <HowToApply />
      <TalkToUs />
      <Details />
      <Faq />
      <AboutResearchHub />
      <References />
      <Footer rfpHref={rfp.rfpHref} />
    </>
  );
  // No RFP to show yet: the call on its own, whose buttons say it opens soon.
  if (!live) {
    return (
      <>
        <Hero rfp={rfp} />
        {call}
        <ActionDock rfp={rfp} />
      </>
    );
  }
  return (
    <LiveRfpActions
      page="epothilone"
      grant={live.grant}
      title={live.work.title}
      imageUrl={live.work.image ?? null}
      guide={PROPOSAL_GUIDE}
      fund={FUND_PANEL}
    >
      <RfpTabs
        config={TABS}
        theme="eb"
        scopeClass="epothilone"
        grantId={live.grant.id!}
        rfpDocumentId={Number(live.work.id)}
        proposalCount={rfp.proposalCount}
        proposalFaces={rfp.proposals.slice(0, 5).map((p) => ({
          name: p.applicant.name,
          avatarUrl: p.applicant.avatarUrl,
        }))}
        displayClass="eb-display"
        bar={
          <RfpTabsBar
            title={live.work.title}
            work={menuWork(live.work)}
            rfpHref={rfp.rfpHref}
            callLink={<HowToApplyLink placement="hero" className="whitespace-nowrap" />}
          />
        }
        hero={<Hero rfp={rfp} underTabs />}
        call={call}
        proposals={
          <RfpProposalsSection
            asTab
            rfp={rfp}
            noun={{ one: DOCUMENT_NAME, many: DOCUMENT_PLURAL }}
            theme="eb"
            displayClass="eb-display"
            apply={<ApplyButton size="lg" />}
            fund={<FundButton size="lg" className="w-full" />}
          />
        }
        dock={<ActionDock rfp={rfp} />}
      />
    </LiveRfpActions>
  );
}
