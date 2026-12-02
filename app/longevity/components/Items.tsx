import { CircleCheck, CircleHelp, type LucideIcon } from 'lucide-react';
import { cn } from '@/utils/styles';
import { ITEMS, ITEMS_CLOSE, ITEMS_HEAD, ITEMS_LEAD, type Item } from '../data/content';
import { ApplyButton } from './Actions';
import { Cited, Lead, Section, SectionHead } from './Parts';
import { ItemPicture } from './Pictures';

/** The icon of each item's first and second labelled line. */
const LINE_ICONS: LucideIcon[] = [CircleCheck, CircleHelp];

/** One labelled line under an item: the first's icon in the mark colour, the second's in the second ink. */
function Line({ index, label, children }: { index: number; label: string; children: string }) {
  const Icon = LINE_ICONS[index] ?? CircleCheck;
  return (
    <p className="flex gap-3 text-[15px] leading-[1.55]">
      <Icon
        aria-hidden
        strokeWidth={2}
        className={cn(
          'mt-[3px] h-4 w-4 shrink-0',
          index === 0 ? 'text-[var(--lv-mark)]' : 'text-[var(--lv-ink-2)]'
        )}
      />
      <span className="text-[var(--lv-soft)]">
        <span className="text-[var(--lv-text)]">{label}: </span>
        <Cited text={children} />
      </span>
    </p>
  );
}

/**
 * One item: its own animated picture on one side and, on the other, its
 * number and title, two or three sentences, and up to two labelled lines.
 * `flip` puts the picture on the right, so the list alternates down the
 * page. On phones the picture comes first and the text follows.
 */
function ItemRow({ item, flip }: { item: Item; flip: boolean }) {
  return (
    <li
      id={`item-${item.n}`}
      className="grid scroll-mt-24 grid-cols-1 items-center gap-x-10 gap-y-6 tablet:grid-cols-12 content-md:gap-x-16"
    >
      <div className={cn('lv-reveal tablet:col-span-6', flip && 'tablet:order-2')}>
        <div className="lv-plate rounded-[6px] border border-[color:var(--lv-line-2)] px-4 py-5 tablet:px-7 tablet:py-9">
          <ItemPicture n={item.n} />
        </div>
      </div>
      <div className={cn('tablet:col-span-6', flip && 'tablet:order-1')}>
        <h3 className="lv-reveal lv-display text-[clamp(27px,2.7vw,38px)] leading-[1.08]">
          <span className="text-[var(--lv-mark)]">{item.n}.</span> {item.title}
        </h3>
        <p className="lv-reveal mt-4 text-[15.5px] leading-[1.62] text-[var(--lv-soft)]">
          <Cited text={item.text} />
        </p>
        {item.lines.length > 0 && (
          <div className="lv-reveal mt-5 space-y-2.5">
            {item.lines.map((line, i) => (
              <Line key={line.label} index={i} label={line.label}>
                {line.text}
              </Line>
            ))}
          </div>
        )}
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

      <div className="mx-auto mt-16 max-w-[40em] border-t border-[color:var(--lv-line)] pt-14 text-center tablet:mt-28 tablet:pt-20">
        <h3 className="lv-reveal lv-display text-[clamp(27px,2.7vw,38px)] leading-[1.08]">
          {ITEMS_CLOSE.title}
        </h3>
        <p className="lv-reveal mx-auto mt-3 max-w-[30em] text-[16px] leading-[1.6] text-[var(--lv-soft)]">
          {ITEMS_CLOSE.text}
        </p>
        <div className="mt-7 flex justify-center">
          <ApplyButton />
        </div>
      </div>
    </Section>
  );
}
