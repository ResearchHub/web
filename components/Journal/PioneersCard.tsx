import Link from 'next/link';
import {
  CARD_BODY,
  CARD_COVER,
  CARD_PEOPLE,
  CARD_SHELL,
  type CardFace,
  CardPeople,
} from '@/components/Home/OpenFundingCard';
import { Icon } from '@/components/ui/icons/Icon';
import { cn } from '@/utils/styles';

export interface PioneersSummary {
  readonly papers: number;
  /** The years they were published in ("2025–2026"). */
  readonly years: string;
  /** A few of the authors, those with a photo. */
  readonly authors: readonly CardFace[];
}

/**
 * The Pioneers as the last card among the registered reports: the papers from
 * the journal's original format, under the journal's own blue cover, opening
 * their page.
 */
export function PioneersCard({ papers, years, authors }: PioneersSummary) {
  return (
    <article data-testid="pioneers-card" className={CARD_SHELL}>
      <div className={cn(CARD_COVER, 'flex items-center justify-center bg-primary-500')}>
        <Icon name="rhJournal2" size={56} color="white" />
      </div>
      <div className={CARD_BODY}>
        <h3 className="text-[15px] font-semibold leading-[1.32] tracking-tight text-gray-900">
          <Link
            href="/journal-pioneers"
            className="outline-none after:absolute after:inset-0 after:content-['']"
          >
            The Pioneers
          </Link>
        </h3>
        <p className="text-[13.5px] leading-snug text-gray-600">
          The journal&rsquo;s first papers, published in its original format.
        </p>
        {authors.length > 0 && (
          <div className={CARD_PEOPLE}>
            <CardPeople faces={authors} label={`${authors[0].alt} and others`} />
          </div>
        )}
        <div className="mt-auto flex items-baseline justify-between gap-3 pt-3 text-[12.5px] text-gray-500">
          <p>
            <strong className="text-[18px] font-semibold tracking-tight text-gray-900">
              {papers}
            </strong>{' '}
            papers
          </p>
          <span>{years}</span>
        </div>
      </div>
    </article>
  );
}
