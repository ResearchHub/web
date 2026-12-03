import { ADVISORS, ADVISORS_HEAD, ADVISORS_MORE, INDEPENDENCE } from '../data/content';
import { Section, SectionHead } from './Parts';

/** A flat colour for each advisor's disc, in turn. None is gold: gold is a flash or a prize. */
const DISCS = [
  'bg-[var(--ll-pink)]',
  'bg-[var(--ll-cyan)]',
  'bg-[var(--ll-coral)]',
  'bg-[var(--ll-lilac)]',
  'bg-[var(--ll-teal)]',
  'bg-[var(--ll-pale)]',
];

const initials = (name: string) =>
  name
    .split(' ')
    .map((part) => part[0])
    .join('');

/**
 * Who advises the challenge: the call's Scientific and Technical Advisor
 * Committee by name, and the call's statement that the project runs
 * independently. They are advisors, not the judges, who are not named.
 */
export function Advisors() {
  return (
    <Section id="advisors" labelledBy="advisors-title">
      <div className="grid grid-cols-1 gap-x-16 gap-y-8 content-md:grid-cols-12">
        <div className="content-md:col-span-5">
          <SectionHead
            id="advisors-title"
            head={ADVISORS_HEAD}
            className="text-[clamp(30px,3.4vw,46px)] leading-[1.06]"
          />
          <p className="ll-reveal mt-5 max-w-[34em] text-[15px] leading-[1.6] text-[var(--ll-soft)]">
            {INDEPENDENCE}
          </p>
        </div>
        <ul className="grid grid-cols-1 gap-3 mobile:grid-cols-2 content-md:col-span-7">
          {ADVISORS.map((name, i) => (
            <li key={name} className="ll-reveal ll-card flex items-center gap-3.5 p-3 pr-5">
              <span
                aria-hidden
                className={`ll-display flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-[16px] text-[var(--ll-on-accent)] ${DISCS[i % DISCS.length]}`}
              >
                {initials(name)}
              </span>
              <span className="ll-display text-[17px] font-bold leading-tight">{name}</span>
            </li>
          ))}
          <li className="ll-reveal flex items-center px-3 text-[15px] text-[var(--ll-mute)]">
            {ADVISORS_MORE}
          </li>
        </ul>
      </div>
    </Section>
  );
}
