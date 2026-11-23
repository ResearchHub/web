import { HomePromptLine } from './HomePromptLine';

/**
 * The signed-in hero, one line: a greeting and a one-line prompt with Draft
 * it. A returning user knows how it works, so there are no steps.
 */
export function HomeGreeting({ firstName }: { readonly firstName: string }) {
  return (
    <div className="flex flex-col gap-2.5 tablet:!flex-row tablet:!items-center tablet:!gap-[18px]">
      <div className="shrink-0">
        <h1 className="font-serif text-[22px] font-medium leading-[1.1] tracking-tight text-gray-900 tablet:!text-[26px]">
          {firstName ? `Hi ${firstName}.` : 'Hi there.'}
        </h1>
        <p className="text-[13px] text-gray-500">What should science find out next?</p>
      </div>
      <HomePromptLine className="flex-1" />
    </div>
  );
}
