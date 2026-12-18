'use client';

import { ZoomableImages } from '@/components/ui/ZoomableImages';
import type { Work } from '@/types/work';
import { cn } from '@/utils/styles';

/**
 * A proposal's own image as a figure, at its own shape so a diagram keeps its
 * edges; a click opens it full screen. `rail` is the small one at the top of
 * the Contents column, beside the text; otherwise it heads the text, across
 * the column. Phones have it at the top of the page instead, in the cover.
 */
export function ProposalCoverFigure({ work, rail = false }: { work: Work; rail?: boolean }) {
  if (!work.image) return null;
  return (
    <ZoomableImages className={rail ? 'pb-2 pt-4' : 'mb-2 mt-5 hidden tablet:block'}>
      <figure>
        {/* eslint-disable-next-line @next/next/no-img-element -- any host a cover is uploaded to */}
        <img
          src={work.image}
          alt=""
          className={cn(
            'w-full border border-gray-200 bg-gray-50 object-contain',
            rail ? 'max-h-64 rounded-md' : 'max-h-72 rounded-lg'
          )}
        />
        <figcaption
          className={cn('text-gray-500', rail ? 'mt-1 px-0.5 text-[11px]' : 'mt-1.5 text-xs')}
        >
          The authors&apos; cover image
        </figcaption>
      </figure>
    </ZoomableImages>
  );
}
