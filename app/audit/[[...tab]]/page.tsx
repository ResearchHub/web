import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { RfpProposalsSection } from '@/components/RfpLanding/RfpProposals';
import { rfpTabMetadata } from '@/components/RfpLanding/tabs/metadata';
import { RfpTabs } from '@/components/RfpLanding/tabs/RfpTabs';
import { RfpTabsBar } from '@/components/RfpLanding/tabs/RfpTabsBar';
import { parseRfpTab } from '@/components/RfpLanding/tabs/tabs';
import { PostService } from '@/services/post.service';
import type { Work } from '@/types/work';
import { ActionDock } from '../components/ActionDock';
import { AddToPoolButton, SubmitProposalButton } from '../components/Actions';
import { AuditRfpActions } from '../components/AuditRfpActions';
import { Hero } from '../components/Hero';
import {
  AboutResearchHub,
  AuditFooter,
  Benefits,
  Faq,
  Problem,
  Proposal,
  Sources,
  TalkToUs,
} from '../components/Sections';
import { PROPOSALS_THEME, TABS, TABS_THEME, rfpPostId, rfpView } from '../data/rfp';

type TabParams = Promise<{ tab?: string[] }>;

/** The call uses the layout's; the other tabs are shared on their own, so they say what they are. */
export async function generateMetadata({ params }: { params: TabParams }): Promise<Metadata> {
  return rfpTabMetadata(TABS, (await params).tab, { name: 'biomedical research audit' });
}

/**
 * The RFP's post, as the RFP page's layout loads it, for the post `rfpPostId`
 * picks in this environment. Null when there is none or the post fails to
 * load; the page then shows an empty pool that opens soon.
 */
async function loadRfp(preview: string | string[] | undefined) {
  const postId = rfpPostId(preview);
  if (postId == null) return null;
  try {
    const work: Work = await PostService.get(String(postId));
    const grant = work.grant;
    if (!grant?.id) return null;
    return { work, grant };
  } catch {
    return null;
  }
}

/**
 * The landing page for the literature-audit request for proposals: fund AI
 * audits of the open biomedical literature, with experts confirming what
 * the models flag. It shares its hero (pool, backers and both buttons, from
 * the live RFP) with /consciousness and nothing else: the style is a
 * marked-up proof, and the page is three short sections (the problem, the
 * proposal, its benefits). All text is server-rendered; the hero's 3D
 * figure starts once its script loads.
 *
 * With the RFP loaded it is tabs (`RfpTabs`): the call, the discussion, the
 * proposals and, on phones, the activity, which wider screens have docked
 * beside the call. Besides the RFP post (`PostService.get`, on the server)
 * it reads the RFP's activity once per visit, and its comments when the
 * discussion first opens.
 */
export default async function AuditPage({
  params: tabParams,
  searchParams,
}: {
  params: TabParams;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  if (!parseRfpTab(TABS, (await tabParams).tab)) notFound();
  const params = await searchParams;
  const live = await loadRfp(params.rfp);
  const rfp = rfpView(live?.work ?? null);
  const call = (
    <>
      <div className="a-body">
        <Problem />
        <Proposal />
        <Benefits />
        <AboutResearchHub />
        <TalkToUs />
        <Faq />
        <Sources />
      </div>
      <AuditFooter />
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
    <AuditRfpActions grant={live.grant} title={live.work.title} imageUrl={live.work.image ?? null}>
      <RfpTabs
        config={TABS}
        theme={TABS_THEME}
        scopeClass="audit"
        grantId={live.grant.id!}
        rfpDocumentId={Number(live.work.id)}
        proposalCount={rfp.proposalCount}
        proposalFaces={rfp.proposals.slice(0, 5).map((p) => ({
          name: p.applicant.name,
          avatarUrl: p.applicant.avatarUrl,
        }))}
        displayClass="a-serif"
        bar={
          <RfpTabsBar
            title={live.work.title}
            work={rfp.menuWork}
            rfpHref={rfp.rfpHref}
            callLink={
              <a
                href="#proposal"
                className="whitespace-nowrap font-medium text-[var(--a-ink)] underline decoration-[color:var(--a-line-2)] underline-offset-4 hover:decoration-current"
              >
                <span className="tablet:hidden">How it works</span>
                <span className="hidden tablet:inline">See how the audit works</span>
              </a>
            }
          />
        }
        hero={<Hero rfp={rfp} underTabs />}
        call={call}
        proposals={
          <div className="a-body">
            <RfpProposalsSection
              asTab
              rfp={{ ...rfp, totalUsd: rfp.raisedUsd, funder: null }}
              noun={{ one: 'proposal', many: 'proposals' }}
              theme={PROPOSALS_THEME}
              displayClass="a-serif"
              apply={<SubmitProposalButton size="lg" />}
              fund={<AddToPoolButton size="lg" className="w-full" />}
            />
          </div>
        }
        dock={<ActionDock rfp={rfp} />}
      />
    </AuditRfpActions>
  );
}
