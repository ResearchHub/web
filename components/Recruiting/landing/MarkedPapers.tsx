import { cn } from '@/utils/styles';
import { Highlight } from './editorial';
import { EXAMPLE_PEOPLE } from './exampleSearchData';

/**
 * Where the person stands in the author line, as their reason in the example
 * says: first or last author of the paper drawn.
 */
const AUTHOR_ROLE = ['first', 'last', 'first'] as const;

const SHEETS = EXAMPLE_PEOPLE.slice(0, 3).map((person, index) => ({
  person,
  paper: person.keyPapers[0],
  role: AUTHOR_ROLE[index],
}));

/** Best fit in the middle and in front; the others lean out from behind it. */
const PLACE = [
  'z-10 tablet:order-2',
  'hidden tablet:order-1 tablet:block tablet:translate-x-2 tablet:translate-y-8 tablet:-rotate-3',
  'hidden tablet:order-3 tablet:block tablet:-translate-x-2 tablet:translate-y-10 tablet:rotate-2',
] as const;

/** An abstract, as grey lines: how wide each one runs. */
const LINES = ['100%', '94%', '98%', '88%', '96%', '62%'] as const;

/**
 * The hero's picture: the papers behind a list, lying on the page with each
 * person's name marked in the author line. The people and papers are the
 * example's, so they are fictional, and the caption says so.
 */
export function MarkedPapers() {
  return (
    <figure>
      <figcaption className="mb-6 text-center text-xs text-[#6b6358]">
        Illustrative. The people and papers shown are fictional.
      </figcaption>
      <ul className="mx-auto grid max-w-[1000px] px-4 tablet:grid-cols-3 tablet:px-6">
        {SHEETS.map(({ person, paper, role }, index) => (
          <li
            key={person.openalexId}
            className={cn(
              'relative -mb-10 rounded-t-md bg-white px-6 pb-16 pt-7 shadow-[0_24px_60px_-24px_rgb(84_62_20/0.4),0_1px_3px_rgb(84_62_20/0.12)] tablet:-mb-16 tablet:px-7',
              PLACE[index]
            )}
          >
            <p className="text-xs font-medium tabular-nums text-gray-500">{paper.year}</p>
            <p className="mt-2 text-balance text-[17px] font-semibold leading-snug text-gray-900">
              {paper.title}
            </p>
            <p className="mt-3 text-sm leading-relaxed text-gray-600">
              {role === 'last' && '… '}
              <span className="font-medium text-gray-900">
                <Highlight>{person.name}</Highlight>
              </span>
              {role === 'first' && ' et al.'}
            </p>
            <div aria-hidden="true" className="mt-5 space-y-2.5">
              {LINES.map((width, line) => (
                <span
                  key={line}
                  className="block h-1.5 rounded-full bg-gray-100"
                  style={{ width }}
                />
              ))}
            </div>
          </li>
        ))}
      </ul>
    </figure>
  );
}
