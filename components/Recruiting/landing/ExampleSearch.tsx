import { CandidateTable } from '../CandidateTable';
import { peopleLabel } from '../personFormat';
import { EXAMPLE_BRIEF, EXAMPLE_PEOPLE } from './exampleSearchData';

/**
 * A search as the tool shows it, read-only: the brief that was typed in the
 * chat, then the list it produced. The data is a placeholder (see
 * `exampleSearchData.ts`), and the caption says so.
 */
export function ExampleSearch() {
  return (
    <figure className="overflow-hidden rounded-xl border border-gray-200 bg-white">
      <div className="border-b border-gray-200 bg-gray-50 px-4 py-4 tablet:px-5">
        <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">The brief</p>
        <p className="mt-2 max-w-[760px] text-sm leading-relaxed text-gray-800">{EXAMPLE_BRIEF}</p>
      </div>

      <div className="flex items-center gap-3 border-b border-gray-200 px-4 py-2.5">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-gray-900">
            T cell CRISPR screening scientist
          </p>
          <p className="text-xs text-gray-500">{peopleLabel(EXAMPLE_PEOPLE.length)}</p>
        </div>
      </div>

      {/* Focusable so the keyboard can scroll it sideways on a narrow screen. */}
      <div
        tabIndex={0}
        role="region"
        aria-label="Example list of people"
        className="overflow-x-auto focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500"
      >
        <CandidateTable people={EXAMPLE_PEOPLE} />
      </div>

      <figcaption className="border-t border-gray-200 px-4 py-3 text-xs text-gray-500 tablet:px-5">
        Illustrative example. The people, institutions and papers shown are fictional.
      </figcaption>
    </figure>
  );
}
