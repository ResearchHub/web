import { AMOUNT } from '../OpenFundingCard';

/** An amount, or a range of two, inside a line of words: "$1M goal", "$50k–$250k a proposal". */
const IN_WORDS = /(\$[\d,.]+[kKM]?(?:–\$[\d,.]+[kKM]?)?)/;

/** A line of words with its amounts set in the mono face, as every amount on the page is. */
export function Amounts({ text }: { readonly text: string }) {
  return text.split(IN_WORDS).map((part, i) =>
    i % 2 === 1 ? (
      <span key={i} className={AMOUNT}>
        {part}
      </span>
    ) : (
      part
    )
  );
}
