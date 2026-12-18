import { cn } from '@/utils/styles';
import { ITEMS, ITEMS_CLOSE, ITEMS_HEAD, ITEMS_LEAD } from '../data/content';
import { ApplyButton } from './Actions';
import { Cited, Lead, Section, SectionHead } from './Parts';
import { ItemPicture } from './Pictures';

function ItemRow({ item, flip }: { item: (typeof ITEMS)[number]; flip: boolean }) {
  return (
    <li
      id={`item-${item.n}`}
      className="grid scroll-mt-24 grid-cols-1 items-center gap-x-10 gap-y-6 tablet:grid-cols-12 content-md:gap-x-16"
    >
      <div className={cn('fz-reveal tablet:col-span-6', flip && 'tablet:order-2')}>
        <div className="fz-plate rounded-[14px] px-4 py-5 tablet:px-7 tablet:py-9">
          <ItemPicture n={item.n} />
        </div>
      </div>
      <div className={cn('tablet:col-span-6', flip && 'tablet:order-1')}>
        <h3 className="fz-reveal fz-display text-[clamp(27px,2.7vw,38px)] leading-[1.08]">
          <span className="text-[var(--fz-mark)]">{item.n}.</span> {item.title}
        </h3>
        <p className="fz-reveal mt-4 text-[15.5px] leading-[1.62] text-[var(--fz-soft)]">
          <Cited text={item.text} />
        </p>
      </div>
    </li>
  );
}

/**
 * The page's main section: what the call is looking for, as one list. Each
 * item has its own picture, sides alternating, and everything about it is
 * on the page: nothing here sends the reader elsewhere. It ends with an
 * invitation and the apply button.
 */
export function Items() {
  return (
    <Section id="items" labelledBy="items-title">
      <SectionHead id="items-title" head={ITEMS_HEAD} />
      {ITEMS_LEAD && (
        <Lead>
          <Cited text={ITEMS_LEAD} />
        </Lead>
      )}
      <ol className="mt-12 space-y-16 tablet:mt-20 tablet:space-y-28">
        {ITEMS.map((item, i) => (
          <ItemRow key={item.n} item={item} flip={i % 2 === 1} />
        ))}
      </ol>

      <div className="mx-auto mt-16 max-w-[40em] border-t border-[color:var(--fz-line)] pt-14 text-center tablet:mt-28 tablet:pt-20">
        <h3 className="fz-reveal fz-display text-[clamp(27px,2.7vw,38px)] leading-[1.08]">
          {ITEMS_CLOSE.title}
        </h3>
        <p className="fz-reveal mx-auto mt-3 max-w-[30em] text-[16px] leading-[1.6] text-[var(--fz-soft)]">
          {ITEMS_CLOSE.text}
        </p>
        <div className="mt-7 flex justify-center">
          <ApplyButton />
        </div>
      </div>
    </Section>
  );
}
