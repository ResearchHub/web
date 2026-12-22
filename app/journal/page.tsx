import { Metadata } from 'next';
import { buildOpenGraphMetadata } from '@/lib/metadata';
import { PageLayout } from '@/app/layouts/PageLayout';
import { SplitHero } from '@/components/Home/SplitHero';
import { EditorialBoard } from '@/components/Journal/EditorialBoard';
import {
  JOURNAL_LINKS,
  JournalBlock,
  JournalPublisher,
  JournalSteps,
} from '@/components/Journal/JournalDetails';
import { summarizePioneers } from '@/components/Journal/lib/pioneersFeed';
import { JournalPageContent } from './JournalPageContent';

export const metadata: Metadata = buildOpenGraphMetadata({
  title: 'ResearchHub Journal',
  description:
    'Where funded science becomes published science. Peer-reviewed registered reports from fully funded research proposals.',
  url: '/journal',
});

/**
 * The journal, in /fund's look across the page's full box: the headline
 * beside how a study gets published and the journal's own blue block, which
 * holds its terms and its editors; right under them the registered reports as
 * cards, The Pioneers last (JournalPageContent); then the editorial board in
 * full and who publishes the journal.
 */
export default function JournalPage() {
  return (
    <PageLayout>
      <div className="text-navy">
        <SplitHero
          id="journal-title"
          title="Where funded science becomes published science."
          lead="Studies funded on ResearchHub, published as registered reports with open, paid peer review."
          links={JOURNAL_LINKS}
          aside={
            <div className="grid gap-3">
              <JournalSteps />
              <JournalBlock />
            </div>
          }
        />

        <div className="mt-10 tablet:!mt-12">
          <JournalPageContent pioneers={summarizePioneers()} />
        </div>

        <div className="mt-14 tablet:!mt-16">
          <EditorialBoard lead="The researchers who edit the journal." />
        </div>

        <div className="mt-10">
          <JournalPublisher />
        </div>
      </div>
    </PageLayout>
  );
}
