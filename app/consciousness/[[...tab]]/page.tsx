import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ActionDock, TabbedActionDock } from '../components/ActionDock';
import { Hero } from '../components/Hero';
import { HeroBar } from '../components/HeroBar';
import { HowItWorks } from '../components/HowItWorks';
import { Phases } from '../components/Phases';
import { AboutResearchHub, Faq, Proposals, Sources, TalkToUs } from '../components/Process';
import { Questions } from '../components/Questions';
import { RfpTabs } from '../components/RfpTabs';
import { SetSwitcher } from '../components/SetSwitcher';
import { Claim, Timeline } from '../components/Story';
import { parseSet } from '../theme';
import { parseHero } from '../sets/heroes';
import { isCampaignRfp, rfpPostId, rfpView } from '../data/rfp';
import { LiveRfpActions } from '../components/LiveRfpActions';
import { PostService } from '@/services/post.service';
import type { Work } from '@/types/work';
import { ActivityRail } from '../components/activity/ActivityRail';
import { RfpActivityProvider } from '../components/activity/RfpActivity';
import { Theories } from '../components/theories/Theories';
import { parseTab, tabHref } from '../tabs';
import { ActivityTab } from '../components/activity/ActivityTab';
import { buildOpenGraphMetadata } from '@/lib/metadata';

/**
 * The RFP's post, as the RFP page's layout loads it
 * (`app/rfp/[id]/[slug]/layout.tsx`), for the post `rfpPostId` picks in this
 * environment. Null when there is none or the post fails to load (a pending
 * RFP is not public yet); the page then shows an empty pool that opens soon.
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

type TabParams = Promise<{ tab?: string[] }>;

/** The call uses the layout's; the other tabs are shared on their own, so they say what they are. */
export async function generateMetadata({ params }: { params: TabParams }): Promise<Metadata> {
  const tab = parseTab((await params).tab);
  if (tab !== 'theories' && tab !== 'proposals') return {};
  const copy =
    tab === 'theories'
      ? {
          title: 'What’s your theory of consciousness?',
          description:
            'Nobody has settled how consciousness arises. Read what people think, and post your own theory with a way to test it.',
        }
      : {
          title: 'Proposals to explain consciousness',
          description: 'The experiments proposed so far on how consciousness arises.',
        };
  return buildOpenGraphMetadata({ ...copy, url: tabHref(tab), image: '/consciousness/og.jpg' });
}

/**
 * The landing page for the consciousness request for proposals. The pool,
 * backers, proposals and both buttons are the live RFP's (`data/rfp.ts` says
 * which post); /rfp/<id>/<slug> redirects here on production (see
 * `next.config.js`). All text is server-rendered; the figures
 * are server-drawn stills that come alive once their script loads.
 * It uses the Poster set. For design review, `?design=1&set=ink|clay|spectral|engraved|micrograph`
 * swaps every figure and the palette for another graphic set (compare them
 * all at /consciousness/figures).
 *
 * With the RFP loaded the page is three tabs (`RfpTabs`): the call, people's
 * theories and the proposals, with the RFP's activity docked beside the call
 * from below the hero.
 */
export default async function OrchOrPage({
  params: tabParams,
  searchParams,
}: {
  params: TabParams;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  if (!parseTab((await tabParams).tab)) notFound();
  const params = await searchParams;
  // The other graphic sets and hero candidates are for design review, so
  // `?set=` and `?hero=` only apply with `?design=1`, as the pickers do.
  const design = params.design === '1';
  const set = parseSet(design ? params.set : undefined);
  const hero = parseHero(design ? params.hero : undefined);
  const live = await loadRfp(params.rfp);
  const rfp = rfpView(live?.work ?? null);
  if (live) {
    const documentId = Number(live.work.id);
    return (
      <LiveRfpActions
        grant={live.grant}
        title={live.work.title}
        imageUrl={live.work.image ?? null}
        showTaxLine={isCampaignRfp(params.rfp)}
      >
        <RfpActivityProvider grantId={live.grant.id!} rfpDocumentId={documentId}>
          <RfpTabs
            proposalCount={rfp.proposalCount}
            backerCount={rfp.backerCount}
            rfpDocumentId={documentId}
            faces={{
              call: rfp.backers.slice(0, 5).map(({ name, avatarUrl }) => ({ name, avatarUrl })),
              proposals: rfp.proposals.slice(0, 5).map((p) => ({
                name: p.applicant.name,
                avatarUrl: p.applicant.avatarUrl ?? null,
              })),
            }}
            hero={<Hero set={set} hero={hero} rfp={rfp} underTabs />}
            bar={<HeroBar rfp={rfp} title={live.work.title} set={set} />}
            panels={{
              call: (
                <>
                  <Claim />
                  <Timeline />
                  <Questions set={set} />
                  <HowItWorks rfp={rfp} />
                  <Phases rfp={rfp} />
                  <AboutResearchHub />
                  <TalkToUs />
                  <Faq />
                  <Sources />
                </>
              ),
              theories: <Theories documentId={documentId} />,
              proposals: <Proposals rfp={rfp} asTab />,
              activity: <ActivityTab rfpDocumentId={documentId} />,
            }}
            rail={<ActivityRail rfpDocumentId={documentId} />}
            dock={<TabbedActionDock rfp={rfp} />}
          />
        </RfpActivityProvider>
        {design && <SetSwitcher current={set} hero={hero} />}
      </LiveRfpActions>
    );
  }
  // No RFP to show yet: the call on its own, with an empty pool that opens soon.
  return (
    <>
      <Hero set={set} hero={hero} rfp={rfp} />
      <Claim />
      <Timeline />
      <Questions set={set} />
      <HowItWorks rfp={rfp} />
      <Proposals rfp={rfp} />
      <Phases rfp={rfp} />
      <AboutResearchHub />
      <TalkToUs />
      <Faq />
      <Sources />
      <ActionDock rfp={rfp} />
      {design && <SetSwitcher current={set} hero={hero} />}
    </>
  );
}
