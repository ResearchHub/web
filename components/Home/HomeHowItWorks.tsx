import { HOME_STEPS } from './homeCopy';

/** Three numbered steps under the prompt: in a row from the tablet up, a column on phones. */
export function HomeHowItWorks() {
  return (
    <section aria-labelledby="home-how" className="mx-auto mt-9 max-w-[820px] tablet:!mt-12">
      <h2
        id="home-how"
        className="mx-auto mb-5 max-w-[360px] text-xs font-semibold uppercase tracking-[0.08em] text-gray-400 tablet:!mb-7 tablet:!max-w-none tablet:!text-center"
      >
        How it works
      </h2>
      <ol className="mx-auto grid max-w-[360px] grid-cols-1 gap-3.5 tablet:!max-w-none tablet:!grid-cols-3 tablet:!gap-0">
        {HOME_STEPS.map((step, index) => (
          <li
            key={step.title}
            className="relative grid grid-cols-[29px_1fr] gap-x-3 tablet:!block tablet:!px-[18px] tablet:!text-center"
          >
            {/* The line joining a step to the one before it, from the tablet up. */}
            {index > 0 && (
              <span
                aria-hidden
                className="absolute left-[calc(-50%+22px)] right-[calc(50%+22px)] top-3.5 hidden h-px bg-gray-200 tablet:!block"
              />
            )}
            <span className="row-span-2 grid h-[29px] w-[29px] place-items-center rounded-full border border-gray-200 bg-white text-[13px] font-semibold text-gray-500 tablet:!mx-auto tablet:!mb-2.5">
              {index + 1}
            </span>
            <b className="block text-[15px] font-semibold text-gray-900">{step.title}</b>
            <span className="text-[13.5px] text-gray-500">{step.text}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
