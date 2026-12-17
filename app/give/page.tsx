import { PageLayout } from '@/app/layouts/PageLayout';
import { buildOpenGraphMetadata } from '@/lib/metadata';
import { GiveCall } from './components/GiveCall';
import { GiveDafSteps } from './components/GiveDafSteps';
import { GiveFooter } from './components/GiveFooter';
import { GiveFunded } from './components/GiveFunded';
import { GiveHero } from './components/GiveHero';
import { GiveQuestions } from './components/GiveQuestions';

export const metadata = buildOpenGraphMetadata({
  title: 'Fund the science you care about',
  description:
    'Fund open research on ResearchHub from any donor-advised fund, by card or by wire. Charitable gifts are held by Endaoment, a 501(c)(3).',
  url: '/give',
});

/**
 * How to give to research on ResearchHub, for donors: which DAFs work, the three steps of a
 * DAF gift, the scientists we have funded, a call with our chief of staff, and questions. Replaces /giving and /daf, which
 * redirect here.
 */
export default function GivePage() {
  return (
    <PageLayout topBar="home" bottomBanner={<GiveFooter />}>
      <div className="flex flex-col gap-20 pb-20 pt-6 tablet:!gap-24 tablet:!pt-10">
        <GiveHero />
        <GiveDafSteps />
        <GiveFunded />
        <GiveCall />
        <GiveQuestions />
      </div>
    </PageLayout>
  );
}
