import Link from 'next/link';
import { cn } from '@/utils/styles';
import { HOME_SIDE_SWITCHES, type HomeSideSwitchKey } from '../hero/homeSideSwitches';
import { HOME_PREVIEW_PARAM, HOME_SIDE_SWITCH_PARAM } from './homePreviewFlag';
import { HOME_PREVIEWS, type HomePreviewKey } from './homePreviews';

const BAR =
  'mx-auto flex w-fit max-w-[calc(100vw-32px)] items-center gap-1 overflow-x-auto rounded-full border border-gray-200 bg-white/95 p-1 shadow-lg backdrop-blur';

function Choices<Key extends string>({
  label,
  keys,
  labelOf,
  hrefOf,
  current,
}: {
  readonly label: string;
  readonly keys: readonly Key[];
  readonly labelOf: (key: Key) => string;
  readonly hrefOf: (key: Key) => string;
  readonly current: Key;
}) {
  return (
    <nav aria-label={label} className={BAR}>
      <span className="whitespace-nowrap px-2.5 text-xs font-semibold text-gray-500">{label}</span>
      {keys.map((key) => (
        <Link
          key={key}
          href={hrefOf(key)}
          scroll={false}
          aria-current={key === current ? 'page' : undefined}
          className={cn(
            'whitespace-nowrap rounded-full px-3 py-1.5 text-[13px] font-medium transition-colors',
            key === current ? 'bg-gray-900 text-white' : 'text-gray-600 hover:bg-gray-100'
          )}
        >
          {labelOf(key)}
        </Link>
      ))}
    </nav>
  );
}

/**
 * The previews, as bars at the foot of the window: the homepage as each kind
 * of user sees it, with made-up data, and for a visitor, the ways to switch
 * between funders and scientists. Development and preview deploys only.
 */
export function HomePreviewBar({
  current,
  sideSwitch,
}: {
  readonly current: HomePreviewKey;
  /** How the visitor's hero switches sides, when the preview is signed out. */
  readonly sideSwitch: HomeSideSwitchKey | null;
}) {
  return (
    <div className="fixed inset-x-0 bottom-4 z-[70] flex flex-col gap-2">
      {sideSwitch && (
        <Choices
          label="Switch"
          keys={Object.keys(HOME_SIDE_SWITCHES) as HomeSideSwitchKey[]}
          labelOf={(key) => HOME_SIDE_SWITCHES[key]}
          hrefOf={(key) => `/?${HOME_PREVIEW_PARAM}=visitor&${HOME_SIDE_SWITCH_PARAM}=${key}`}
          current={sideSwitch}
        />
      )}
      <Choices
        label="Preview as"
        keys={Object.keys(HOME_PREVIEWS) as HomePreviewKey[]}
        labelOf={(key) => HOME_PREVIEWS[key].label}
        hrefOf={(key) =>
          key === 'visitor' && sideSwitch
            ? `/?${HOME_PREVIEW_PARAM}=visitor&${HOME_SIDE_SWITCH_PARAM}=${sideSwitch}`
            : `/?${HOME_PREVIEW_PARAM}=${key}`
        }
        current={current}
      />
    </div>
  );
}
