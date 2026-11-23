import { HOME_STEPS } from './homeCopy';
import { HOME_COLUMN_LABEL } from './homeLayout';

/**
 * How it works: three steps in a row under the prompt, and from 1024px up a
 * column of them beside it, over Activity.
 */
export function HomeSteps() {
  return (
    <div className="min-w-0">
      <p aria-hidden className={`mb-3 hidden lg:!block ${HOME_COLUMN_LABEL}`}>
        How it works
      </p>
      <ol aria-label="How it works" className="grid grid-cols-3 gap-x-2 lg:!grid-cols-1 lg:!gap-4">
        {HOME_STEPS.map((step, index) => (
          <li key={step.title} className="relative flex items-start gap-2.5">
            {index < HOME_STEPS.length - 1 && (
              <span
                aria-hidden
                className="absolute -bottom-3.5 left-[11px] top-[27px] hidden w-px bg-gray-200 lg:!block"
              />
            )}
            <span className="grid h-[23px] w-[23px] shrink-0 place-items-center rounded-full border border-gray-200 bg-white text-xs font-semibold text-gray-500">
              {index + 1}
            </span>
            <span className="min-w-0">
              <b className="block text-sm font-semibold leading-tight text-gray-900">
                {step.title}
              </b>
              <span className="mt-px hidden text-[12.5px] leading-snug text-gray-500 tablet:!block">
                {step.text}
              </span>
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
