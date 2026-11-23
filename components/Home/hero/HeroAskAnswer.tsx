import { cn } from '@/utils/styles';
import { HOME_COLUMNS } from '../homeLayout';
import { HomePromptBox } from '../HomePromptBox';
import { AudienceEyebrow, AudienceSteps, HERO_LEDE, HERO_TITLE } from './heroParts';

/** Ask & answer: the two sides in the headline, and how it works for each beside the prompt. */
export function HeroAskAnswer() {
  return (
    <div className={cn('grid grid-cols-1 gap-[18px] lg:!items-center lg:!gap-9', HOME_COLUMNS)}>
      <div className="min-w-0">
        <AudienceEyebrow />
        <h1 className={HERO_TITLE}>
          Funders ask. <em className="text-primary-600">Scientists answer.</em>
        </h1>
        <p className={cn(HERO_LEDE, 'mb-4 tablet:!mb-[18px]')}>
          Describe what you want found out. We’ll draft a funding opportunity, and scientists send
          proposals to answer it.
        </p>
        <HomePromptBox label="Describe what you want found out" />
      </div>
      <AudienceSteps />
    </div>
  );
}
