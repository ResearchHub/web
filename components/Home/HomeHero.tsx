import { cn } from '@/utils/styles';
import { HOME_COLUMNS } from './homeLayout';
import { HomePromptBox } from './HomePromptBox';
import { HomeSteps } from './HomeSteps';

/**
 * The signed-out hero, in the page's two columns: the question and the prompt
 * on the left, how it works on the right over Activity. Below 1024px the
 * steps sit in a row under the box.
 */
export function HomeHero() {
  return (
    <div className={cn('grid grid-cols-1 gap-[18px] lg:!items-center lg:!gap-9', HOME_COLUMNS)}>
      <div className="min-w-0">
        <h1 className="text-balance font-serif text-[30px] font-medium leading-[1.08] tracking-tight text-gray-900 tablet:!text-[42px]">
          What should science <em className="text-primary-600">find out next?</em>
        </h1>
        <p className="mb-4 mt-2 max-w-[640px] text-balance text-[14.5px] text-gray-500 tablet:!mb-[18px] tablet:!text-[15.5px]">
          Describe it in a sentence. We’ll draft a funding opportunity that scientists can apply to.
        </p>
        <HomePromptBox label="What should science find out next?" />
      </div>
      <HomeSteps />
    </div>
  );
}
