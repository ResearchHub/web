import { HOME_PITCH } from '../homeCopy';
import { HomePromptBox } from '../HomePromptBox';
import { AudienceEyebrow, HERO_TITLE, ScientistLink } from './heroParts';

/** Centered: the two sides, one line, the prompt, and the scientist's way in. Nothing beside it. */
export function HeroCentered() {
  return (
    <div className="mx-auto flex max-w-[680px] flex-col items-center text-center">
      <AudienceEyebrow />
      <h1 className={HERO_TITLE}>
        Funders ask. <em className="text-primary-600">Scientists answer.</em>
      </h1>
      <p className="mb-5 mt-2 text-[14.5px] text-gray-500 tablet:!text-[15.5px]">{HOME_PITCH}</p>
      <div className="w-full text-left">
        <HomePromptBox label="Describe a question to fund" />
      </div>
      <ScientistLink className="mt-3" />
    </div>
  );
}
