import { createLucideIcon, Eye, type LucideIcon } from 'lucide-react';
import { cn } from '@/utils/styles';
import { ITEMS, ITEMS_CLOSE, ITEMS_HEAD, ITEMS_LEAD, type Item } from '../data/content';
import { ApplyButton } from './Actions';
import { Cited, Lead, Section, SectionHead } from './Parts';
import { ItemPicture } from './Pictures';

/** A hand pointing right, drawn on Lucide's grid (Lucide has none). */
const HandPointRight = createLucideIcon('HandPointRight', [
  ['path', { d: 'M3 16v-5.5C4.6 8.3 7 7 10 7h10a2.25 2.25 0 0 1 0 4.5h-8', key: 'finger' }],
  [
    'path',
    {
      d: 'M12 11.5a1.75 1.75 0 0 1 0 3.5h-.5a1.75 1.75 0 0 1 0 3.5h-.5a1.5 1.5 0 0 1 0 3H8c-3 0-5-2-5-5',
      key: 'fist',
    },
  ],
  ['path', { d: 'M7 11c1.5 1 3.4 1.2 5 .5', key: 'thumb' }],
]);

/** The icon of each item's first and second labelled line. */
const LINE_ICONS: LucideIcon[] = [Eye, HandPointRight];

/** One labelled line under an item: the first's icon in the mark colour, the second's in the second ink. */
function Line({ index, label, children }: { index: number; label: string; children: string }) {
  const Icon = LINE_ICONS[index] ?? Eye;
  return (
    <p className="flex gap-3 text-[15px] leading-[1.55]">
      <Icon
        aria-hidden
        strokeWidth={2}
        className={cn(
          'mt-[3px] h-4 w-4 shrink-0',
          index === 0 ? 'text-[var(--mg-mark)]' : 'text-[var(--mg-ink-2)]'
        )}
      />
      <span className="text-[var(--mg-soft)]">
        <span className="text-[var(--mg-text)]">{label}: </span>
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
      <div className={cn('mg-reveal tablet:col-span-6', flip && 'tablet:order-2')}>
        <div className="rounded-[20px] border border-[color:var(--mg-line)] bg-[var(--mg-ground-2)] px-4 py-5 tablet:px-7 tablet:py-9">
          <ItemPicture n={item.n} />
        </div>
      </div>
      <div className={cn('tablet:col-span-6', flip && 'tablet:order-1')}>
        <h3 className="mg-reveal mg-display text-[clamp(27px,2.7vw,38px)] leading-[1.08]">
          <span className="text-[var(--mg-mark)]">{item.n}.</span> {item.title}
        </h3>
        <p className="mg-reveal mt-4 text-[15.5px] leading-[1.62] text-[var(--mg-soft)]">
          <Cited text={item.text} />
        </p>
        {item.lines.length > 0 && (
          <div className="mg-reveal mt-5 space-y-2.5">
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

      <div className="mx-auto mt-16 max-w-[40em] border-t border-[color:var(--mg-line)] pt-14 text-center tablet:mt-28 tablet:pt-20">
        <h3 className="mg-reveal mg-display text-[clamp(27px,2.7vw,38px)] leading-[1.08]">
          {ITEMS_CLOSE.title}
        </h3>
        <p className="mg-reveal mx-auto mt-3 max-w-[30em] text-[16px] leading-[1.6] text-[var(--mg-soft)]">
          {ITEMS_CLOSE.text}
        </p>
        <div className="mt-7 flex justify-center">
          <ApplyButton />
        </div>
      </div>
    </Section>
  );
}
