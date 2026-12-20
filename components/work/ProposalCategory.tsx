import { Tag } from 'lucide-react';
import type { Work } from '@/types/work';

/**
 * Under the byline: the proposal's category, or its first topic. On phones
 * only, where the byline stays in the column; from tablet up the hero across
 * the page (ProposalHero) holds the byline.
 */
export function ProposalCategory({ work }: { work: Work }) {
  const category = work.category ?? work.topics?.[0];
  if (!category) return null;
  return (
    <div className="mt-5 flex flex-wrap items-center gap-2 tablet:hidden">
      <span className="inline-flex items-center gap-1.5 rounded-lg bg-gray-100 px-3 py-1.5 text-[13px] font-medium text-gray-700">
        <Tag className="h-3.5 w-3.5 text-gray-500" aria-hidden />
        {category.name}
      </span>
    </div>
  );
}
