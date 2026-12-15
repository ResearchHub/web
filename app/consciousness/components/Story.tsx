import { cn } from '@/utils/styles';
import { OPEN_PROBLEM, TIMELINE } from '../data/content';
import { Sequence } from './Motion';
import { Rich } from './Rich';
import { TenetIcon } from './TenetIcons';

export function Wrap({
  children,
  className,
  id,
  flush = false,
}: {
  children: React.ReactNode;
  className?: string;
  id?: string;
  /** Lines up with the header and tabs at the left, where the rest is centred. */
  flush?: boolean;
}) {
  return (
    <div
      id={id}
      className={cn(
        'w-full px-5 tablet:px-10',
        flush ? 'max-w-[1328px] content-lg:px-16' : 'mx-auto max-w-[1200px] content-lg:px-12',
        className
      )}
    >
      {children}
    </div>
  );
}

export { Refs } from './Refs';

/**
 * The open problem of consciousness in four parts, none settled, with Orch
 * OR's answer to each beneath it: the most developed quantum proposal, and
 * the one that answers all four in one chain.
 */
export function Claim() {
  return (
    <section aria-labelledby="claim-title" className="py-24 tablet:py-32">
      <Wrap>
        <h2
          id="claim-title"
          className="o-reveal o-serif max-w-[14em] text-[clamp(32px,4vw,56px)] leading-[1.06]"
        >
          Consciousness is an open problem
        </h2>

        <Sequence threshold={0.12}>
          <ol className="mt-12 grid grid-cols-1 gap-x-10 gap-y-10 tablet:grid-cols-2 content-md:grid-cols-4">
            {OPEN_PROBLEM.map((part, i) => (
              <li key={part.n} style={{ '--i': i } as React.CSSProperties} className="relative">
                <div className="flex items-end justify-between gap-4">
                  <span className="o-chain-n o-serif block text-[44px] italic leading-none text-[var(--o-gold)]">
                    {part.n}
                  </span>
                  <TenetIcon index={i} />
                </div>
                <div className="o-chain-body">
                  <h3 className="o-serif mt-4 text-[24px] leading-tight">{part.name}</h3>
                  <p className="mt-2 text-[15px] leading-[1.6] text-[var(--o-soft)]">
                    <Rich>{part.text}</Rich>
                  </p>
                  <p className="mt-3 text-[13.5px] leading-[1.55] text-[var(--o-mute)]">
                    <span className="text-[var(--o-text)]">Orch OR:</span>{' '}
                    <Rich>{part.orchOr}</Rich>
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </Sequence>
      </Wrap>
    </section>
  );
}

export { Timeline } from './timeline/Timeline';

/** Photo credits for the timeline, shown with the sources. */
export function PhotoCredits() {
  const people = TIMELINE.flatMap(({ person: { name, photo } }) =>
    photo ? [{ name, photo }] : []
  ).filter((p, i, all) => all.findIndex((q) => q.name === p.name) === i);
  return (
    <p className="mt-10 text-[12.5px] leading-[1.6] text-[var(--o-mute)]">
      Photos, from Wikimedia Commons, show authors of the work cited, not endorsers of this call:{' '}
      {people.map((p, i) => (
        <span key={p.name}>
          {p.name} by{' '}
          <a
            href={p.photo.sourceUrl}
            className="underline underline-offset-2 hover:text-[var(--o-text)]"
          >
            {p.photo.author}
          </a>
          ,{' '}
          <a
            href={p.photo.licenceUrl}
            className="underline underline-offset-2 hover:text-[var(--o-text)]"
          >
            {p.photo.licence}
          </a>
          , cropped{i < people.length - 1 ? '; ' : '.'}
        </span>
      ))}
    </p>
  );
}
