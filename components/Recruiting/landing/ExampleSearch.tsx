import { CandidateCards } from '../CandidateCards';
import { EXAMPLE_BRIEF, EXAMPLE_PEOPLE } from './exampleSearchData';

/**
 * A search as the tool shows it, read-only: the brief that was typed in the
 * chat, then the list it produced. The data is a placeholder (see
 * `exampleSearchData.ts`).
 */
export function ExampleSearch() {
  return (
    <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
      <div className="border-b border-gray-200 bg-gray-50 px-4 py-4 tablet:px-5">
        <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Example brief</p>
        <p className="mt-2 max-w-[760px] text-sm leading-relaxed text-gray-800">{EXAMPLE_BRIEF}</p>
      </div>

      <section aria-label="Example list of people" className="-mb-px">
        <CandidateCards people={EXAMPLE_PEOPLE} />
      </section>
    </div>
  );
}
