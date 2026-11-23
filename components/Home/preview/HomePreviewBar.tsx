import Link from 'next/link';
import { cn } from '@/utils/styles';
import { HOME_PREVIEW_PARAM } from './homePreviewFlag';
import { HOME_PREVIEWS, type HomePreviewKey } from './homePreviews';

/**
 * The previews, as a bar at the foot of the window: the homepage as each kind
 * of user sees it, with made-up data. Development and preview deploys only.
 */
export function HomePreviewBar({ current }: { readonly current: HomePreviewKey }) {
  return (
    <nav
      aria-label="Preview the homepage as"
      className="fixed inset-x-0 bottom-4 z-[70] mx-auto flex w-fit max-w-[calc(100vw-32px)] items-center gap-1 overflow-x-auto rounded-full border border-gray-200 bg-white/95 p-1 shadow-lg backdrop-blur"
    >
      <span className="whitespace-nowrap px-2.5 text-xs font-semibold text-gray-500">
        Preview as
      </span>
      {(Object.keys(HOME_PREVIEWS) as HomePreviewKey[]).map((key) => (
        <Link
          key={key}
          href={`/?${HOME_PREVIEW_PARAM}=${key}`}
          scroll={false}
          aria-current={key === current ? 'page' : undefined}
          className={cn(
            'whitespace-nowrap rounded-full px-3 py-1.5 text-[13px] font-medium transition-colors',
            key === current ? 'bg-gray-900 text-white' : 'text-gray-600 hover:bg-gray-100'
          )}
        >
          {HOME_PREVIEWS[key].label}
        </Link>
      ))}
    </nav>
  );
}
