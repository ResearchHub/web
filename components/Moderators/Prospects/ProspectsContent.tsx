'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Tabs } from '@/components/ui/Tabs';
import { ProspectLeadsTab } from './ProspectLeadsTab';
import { ProspectWatchlistTab } from './ProspectWatchlistTab';

const TABS = [
  { id: 'leads', label: 'Leads' },
  { id: 'watchlist', label: 'Watchlist' },
];

/**
 * People on X who want research done or show interest in a research area,
 * for the outreach team to contact by hand, and the watchlist of accounts read.
 */
export function ProspectsContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const activeTab = searchParams.get('tab') === 'watchlist' ? 'watchlist' : 'leads';

  const handleTabChange = (tabId: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (tabId === 'watchlist') params.set('tab', 'watchlist');
    else params.delete('tab');
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  return (
    <div className="flex h-full flex-col p-4 pb-20 tablet:!pb-4">
      <h1 className="text-2xl font-semibold text-gray-900">Prospects</h1>
      <p className="mt-1 text-sm text-gray-600">
        People on X who said they want research done or who show real interest in a research area. X
        is checked every 4 hours.
      </p>

      <Tabs tabs={TABS} activeTab={activeTab} onTabChange={handleTabChange} className="mt-4" />

      <div className="mt-4">
        {activeTab === 'leads' ? <ProspectLeadsTab /> : <ProspectWatchlistTab />}
      </div>
    </div>
  );
}
