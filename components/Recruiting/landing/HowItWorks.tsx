import type { ReactNode } from 'react';
import { ArrowRight } from 'lucide-react';
import { SECTION_HEADING } from './landingStyle';

const STEPS: ReadonlyArray<{ title: string; body: string; picture: ReactNode }> = [
  {
    title: 'It reads the research',
    body: 'Your brief is matched against published papers, by meaning as well as by keyword. Not against job titles.',
    picture: <PapersPicture />,
  },
  {
    title: 'It finds who did the work',
    body: 'The scientists who led the matching papers get the credit. Several matching papers put a name higher.',
    picture: <PeoplePicture />,
  },
  {
    title: 'It fits them to your role',
    body: 'Experience, sector and country are applied, and you get a ranked short list with the papers attached.',
    picture: <ListPicture />,
  },
];

/** How a brief becomes a list, in three pictures. */
export function HowItWorks() {
  return (
    <section
      id="how-it-works"
      aria-labelledby="how-it-works-heading"
      className="flex w-full max-w-[1100px] scroll-mt-24 flex-col items-center gap-6"
    >
      <h2 id="how-it-works-heading" className={SECTION_HEADING}>
        How we find the match
      </h2>
      <ol className="grid w-full gap-10 rounded-[20px] border border-gray-200 bg-white p-6 shadow-[0_24px_60px_rgb(17_24_39/0.06)] tablet:p-7 tablet:pb-8 lg:grid-cols-3 lg:gap-7">
        {STEPS.map((step, i) => (
          <li key={step.title} className="relative">
            <div className="mx-auto max-w-[366px] lg:max-w-none">{step.picture}</div>
            {i > 0 && (
              <ArrowRight
                aria-hidden="true"
                className="absolute -left-3.5 top-[130px] hidden h-6 w-6 -translate-x-1/2 text-gray-400 lg:block"
              />
            )}
            <div className="mt-4 flex gap-3">
              <span
                aria-hidden="true"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gray-900 text-[13px] font-semibold text-white"
              >
                {i + 1}
              </span>
              <div>
                <h3 className="text-base font-semibold text-gray-900">{step.title}</h3>
                <p className="mt-1 text-sm leading-normal text-gray-600">{step.body}</p>
              </div>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

const PICTURE = 'block h-auto w-full';

/** A fan of papers: where each lies, its lean, and which of its lines match the brief. */
const PAPERS = [
  { x: 42, y: 100, lean: -12, marked: [2] },
  { x: 90, y: 82, lean: -6, marked: [1, 4] },
  { x: 140, y: 74, lean: 0, marked: [0, 3, 5] },
  { x: 190, y: 82, lean: 6, marked: [2, 3] },
  { x: 238, y: 100, lean: 12, marked: [4] },
] as const;
const LINES = [0, 1, 2, 3, 4, 5, 6, 7];

function lineWidth(line: number, marked: boolean): number {
  if (line === LINES.length - 1) return 42;
  return marked ? 55 : 68;
}

function PapersPicture() {
  return (
    <svg aria-hidden="true" viewBox="0 0 366 290" className={PICTURE}>
      {PAPERS.map(({ x, y, lean, marked }) => (
        <g key={x} transform={`rotate(${lean} ${x + 44} ${y + 58})`}>
          <rect
            x={x + 1}
            y={y + 5}
            width="88"
            height="116"
            rx="7"
            className="fill-gray-900/[0.07]"
          />
          <rect x={x} y={y} width="88" height="116" rx="7" className="fill-white stroke-gray-200" />
          <rect x={x + 10} y={y + 12} width="48" height="6" rx="3" className="fill-gray-400" />
          {LINES.map((line) => {
            const isMarked = (marked as readonly number[]).includes(line);
            return (
              <rect
                key={line}
                x={x + 10}
                y={y + 28 + line * 10}
                width={lineWidth(line, isMarked)}
                height="5"
                rx="2.5"
                className={isMarked ? 'fill-primary-300' : 'fill-gray-200'}
              />
            );
          })}
        </g>
      ))}
    </svg>
  );
}

/** The three people drawn: how long the name is, how many papers, and the reason's length. */
const PEOPLE = [
  { name: 96, papers: 3, reason: 104 },
  { name: 78, papers: 2, reason: 92 },
  { name: 104, papers: 1, reason: 84 },
] as const;

function PersonMark({ x, y, r }: { readonly x: number; readonly y: number; readonly r: number }) {
  return (
    <>
      <circle cx={x} cy={y} r={r} className="fill-gray-100" />
      <g
        transform={`translate(${x} ${y}) scale(${r / 18})`}
        className="fill-none stroke-gray-900"
        strokeWidth="2"
        strokeLinecap="round"
      >
        <circle cx="0" cy="-4" r="4" />
        <path d="M-7 8a7 7 0 0 1 14 0" />
      </g>
    </>
  );
}

function PaperMark({ x, y }: { readonly x: number; readonly y: number }) {
  return (
    <>
      <rect
        x={x}
        y={y}
        width="12"
        height="15"
        rx="2.5"
        className="fill-white stroke-gray-400"
        strokeWidth="1.4"
      />
      <path
        d={`M${x + 3} ${y + 6}h6`}
        className="stroke-primary-300"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </>
  );
}

function PeoplePicture() {
  return (
    <svg aria-hidden="true" viewBox="367 0 366 290" className={PICTURE}>
      {PEOPLE.map((person, i) => {
        const y = 44 + i * 72;
        return (
          <g key={person.name}>
            <rect
              x="441"
              y={y + 5}
              width="220"
              height="58"
              rx="12"
              className="fill-gray-900/[0.07]"
            />
            <rect
              x="440"
              y={y}
              width="220"
              height="58"
              rx="12"
              className="fill-white stroke-gray-200"
            />
            <PersonMark x={472} y={y + 29} r={17} />
            <rect
              x="500"
              y={y + 15}
              width={person.name}
              height="8"
              rx="4"
              className="fill-gray-900"
            />
            {LINES.slice(0, person.papers).map((paper) => (
              <PaperMark key={paper} x={500 + paper * 18} y={y + 31} />
            ))}
          </g>
        );
      })}
    </svg>
  );
}

const FILTERS = [
  { label: 'Experience', x: 806, width: 84 },
  { label: 'Sector', x: 897, width: 58 },
  { label: 'Country', x: 962, width: 66 },
] as const;

function ListPicture() {
  return (
    <svg aria-hidden="true" viewBox="734 0 366 290" className={PICTURE}>
      {FILTERS.map(({ label, x, width }) => (
        <g key={label}>
          <rect
            x={x}
            y="40"
            width={width}
            height="26"
            rx="13"
            className="fill-white stroke-gray-200"
          />
          <text
            x={x + width / 2}
            y="57"
            textAnchor="middle"
            className="fill-gray-900 text-[11.5px] font-semibold"
          >
            {label}
          </text>
        </g>
      ))}
      <rect x="807" y="85" width="222" height="178" rx="12" className="fill-gray-900/[0.07]" />
      <rect
        x="806"
        y="80"
        width="222"
        height="178"
        rx="12"
        className="fill-white stroke-gray-200"
      />
      {PEOPLE.map((person, i) => {
        const y = 112 + i * 58;
        return (
          <g key={person.name}>
            <text x="826" y={y + 5} textAnchor="middle" className="fill-gray-900 text-sm font-bold">
              {i + 1}
            </text>
            <PersonMark x={858} y={y} r={15} />
            <rect
              x="882"
              y={y - 12}
              width={person.name}
              height="8"
              rx="4"
              className="fill-gray-900"
            />
            <PaperMark x={882} y={y + 3} />
            <rect
              x="900"
              y={y + 8}
              width={person.reason}
              height="6"
              rx="3"
              className="fill-gray-300"
            />
            {i < PEOPLE.length - 1 && <path d={`M822 ${y + 29}h190`} className="stroke-gray-100" />}
          </g>
        );
      })}
    </svg>
  );
}
