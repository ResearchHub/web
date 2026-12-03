import { RULES, RULES_HEAD } from '../data/content';
import { RuleIcon } from './Icons';
import { Section, SectionHead } from './Parts';

/**
 * The call's eligibility and guidelines as six rules, each with its own
 * icon: which plates count, who may enter and who may not, what is fixed in
 * advance, what is shared, and how to behave.
 */
export function Rules() {
  return (
    <Section id="rules" labelledBy="rules-title">
      <SectionHead id="rules-title" head={RULES_HEAD} />
      <ul className="mt-10 grid grid-cols-1 gap-5 tablet:mt-14 tablet:grid-cols-2 lg:grid-cols-3">
        {RULES.map((rule) => (
          <li key={rule.id} className="ll-reveal ll-card p-6 tablet:p-7">
            <RuleIcon id={rule.id} className="h-[60px] w-[60px]" />
            <h3 className="ll-display mt-5 text-[22px] leading-[1.12]">{rule.title}</h3>
            <p className="mt-2 text-[15px] leading-[1.58] text-[var(--ll-soft)]">{rule.text}</p>
          </li>
        ))}
      </ul>
    </Section>
  );
}
