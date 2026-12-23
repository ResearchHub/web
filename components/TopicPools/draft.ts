import { TopicPoolService } from '@/services/topicPool.service';
import type { PoolQuestion, QuestionDraft } from '@/types/topicPool';

const STOP_WORDS = new Set(
  'the and for are does did can why what how when who will would could should some people with that this from have has just more than into your you not but any all really actually whether know help helps they them their'.split(
    ' '
  )
);

/** The words that say what a sentence is about, so "saunas" meets "sauna". */
const wordsOf = (text: string) =>
  text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((word) => word.length > 2 && !STOP_WORDS.has(word))
    .map((word) => (word.length > 4 ? word.replace(/(ing|ed|s)$/, '') : word));

/** "whether coffee helps" as a question; anything else gets a capital and a question mark. */
export function asQuestion(text: string): string {
  let trimmed = text.trim();
  while (/[.?!]$/.test(trimmed)) trimmed = trimmed.slice(0, -1);
  const [first, ...rest] = trimmed.split(' ');
  const isClaim = rest.length > 0 && ['if', 'whether'].includes(first.toLowerCase());
  const sentence = isClaim ? `Is it true that ${rest.join(' ')}` : trimmed;
  return `${sentence.charAt(0).toUpperCase()}${sentence.slice(1)}?`;
}

/** The open question that shares most words with `text`, if at least two. */
export function findSimilar(text: string, questions: readonly PoolQuestion[]): PoolQuestion[] {
  const words = new Set(wordsOf(text));
  const enough = Math.min(2, words.size);
  if (enough === 0) return [];
  return questions
    .filter(({ status }) => status !== 'DECLINED')
    .map((question) => ({
      question,
      shared: new Set(wordsOf(question.title).filter((word) => words.has(word))).size,
    }))
    .filter(({ shared }) => shared >= enough)
    .sort((a, b) => b.shared - a.shared)
    .slice(0, 1)
    .map(({ question }) => question);
}

export async function draftQuestion(text: string): Promise<QuestionDraft> {
  const pools = await TopicPoolService.getPools();
  return {
    wordings: [asQuestion(text)],
    similar: findSimilar(
      text,
      pools.flatMap(({ questions }) => questions)
    ),
    suggestedPoolSlug: pools[0]?.slug ?? '',
    pools: pools.map(({ slug, name, tagline, round }) => ({
      slug,
      name,
      tagline,
      roundUsd: round.totalUsd,
    })),
  };
}
