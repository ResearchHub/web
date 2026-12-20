import type { Metadata } from 'next';
import { buildOpenGraphMetadata } from '@/lib/metadata';
import { parseRfpTab, rfpTabHref, rfpTabLabel, type RfpTabsConfig } from './tabs';

/**
 * A tab's own title and description, for a page's `generateMetadata`: the
 * proposals and the discussion are shared on their own, so they say what
 * they are. The call (and the activity) keep the layout's.
 */
export function rfpTabMetadata(
  config: RfpTabsConfig,
  segments: string[] | undefined,
  /** The call's short name ("BPC-157") and the page's share image. */
  { name, image }: { name: string; image?: string }
): Metadata {
  const tab = parseRfpTab(config, segments);
  if (tab === 'proposals') {
    const label = rfpTabLabel(config, tab);
    return buildOpenGraphMetadata({
      title: `${label} for the ${name} call`,
      description: `The ${label.toLowerCase()} sent to the ${name} call so far, and who has backed it.`,
      url: rfpTabHref(config, tab),
      image,
    });
  }
  if (tab === 'discussion' && config.discussion) {
    return buildOpenGraphMetadata({
      title: `${config.discussion.label}: ${name}`,
      description: `Questions and ideas about the ${name} call. Ask yours, or answer someone else’s.`,
      url: rfpTabHref(config, tab),
      image,
    });
  }
  return {};
}
