import { HOME_PITCH } from '../homeCopy';
import { HomePromptBox } from '../HomePromptBox';
import { HERO_TITLE, ScientistLink } from './heroParts';

/** Beside Activity: a headline, one line and the prompt, in the left column over the open funding. */
export function HeroBesideActivity() {
  return (
    <div>
      <h1 className={HERO_TITLE}>
        Where funders and scientists <em className="text-primary-600">meet.</em>
      </h1>
      <p className="mb-5 mt-2 text-[14.5px] text-gray-500 tablet:!text-[15.5px]">{HOME_PITCH}</p>
      <HomePromptBox label="Describe a question to fund" />
      <ScientistLink className="mt-3" />
    </div>
  );
}
