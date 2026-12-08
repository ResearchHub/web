'use client';

import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Inbox, Loader2, RefreshCw, Search } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { Button } from '@/components/ui/Button';
import { ChoicePills } from '@/components/ui/ChoicePills';
import { Input } from '@/components/ui/form/Input';
import { useProspectLeads } from '@/hooks/useProspectLeads';
import { useProspectRuns } from '@/hooks/useProspectRuns';
import { ApiError } from '@/services/types/api';
import type {
  ProspectLead,
  ProspectLeadFilters,
  ProspectLeadSort,
  ProspectLeadStatus,
  ProspectRun,
  ProspectSignal,
  ProspectSource,
} from '@/types/prospect';
import { formatTimeAgo } from '@/utils/date';
import { ProspectLeadCard } from './ProspectLeadCard';
import { SIGNAL_LABEL, SOURCE_LABEL } from './prospectLabels';

const SEARCH_DEBOUNCE_MS = 400;

const STATUSES: ProspectLeadStatus[] = ['new', 'contacted', 'dismissed'];
const SIGNALS: ProspectSignal[] = ['wish', 'interest'];
const SOURCES: ProspectSource[] = ['watchlist', 'intent', 'grok'];

const STATUS_CHOICES = [
  { value: 'new', label: 'New' },
  { value: 'contacted', label: 'Contacted' },
  { value: 'dismissed', label: 'Dismissed' },
] as const;
const SIGNAL_CHOICES = SIGNALS.map((value) => ({ value, label: SIGNAL_LABEL[value] }));
const SOURCE_CHOICES = SOURCES.map((value) => ({ value, label: SOURCE_LABEL[value] }));
const SORT_CHOICES = [
  { value: 'score', label: 'Best match' },
  { value: 'newest', label: 'Newest' },
] as const;

const pick = <T extends string>(value: string | null, allowed: readonly T[]): T | undefined =>
  allowed.find((item) => item === value);

/**
 * Filters as kept in the URL: no `status` means New and `status=all` means
 * all; no `sort` means best match.
 */
function filtersFromParams(params: URLSearchParams): ProspectLeadFilters {
  const status = params.get('status');
  const page = Number(params.get('page'));
  return {
    status: status === 'all' ? undefined : (pick(status, STATUSES) ?? 'new'),
    signal: pick(params.get('signal'), SIGNALS),
    source: pick(params.get('source'), SOURCES),
    query: params.get('q')?.trim() || undefined,
    sort: params.get('sort') === 'newest' ? 'newest' : 'score',
    page: Number.isInteger(page) && page > 1 ? page : 1,
  };
}

function RunSummary({ run }: Readonly<{ run: ProspectRun }>) {
  const when = formatTimeAgo(run.finishedAt ?? run.startedAt);
  if (run.status === 'failed') {
    return <span className="text-red-600">The last check failed {when}.</span>;
  }
  const noun = run.leadsFound === 1 ? 'lead' : 'leads';
  const found = run.leadsFound === 0 ? 'no new leads' : `${run.leadsFound} new ${noun}`;
  return (
    <span>
      Updated {when} · {found}
    </span>
  );
}

/** Leads found on X, filtered from the URL, with a button that checks X again. */
export function ProspectLeadsTab() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const filters = filtersFromParams(searchParams);
  const { leads, count, pageCount, isLoading, error, reload, setLeadStatus, savingIds } =
    useProspectLeads(filters);
  const onRunFinished = useCallback(() => void reload(), [reload]);
  const runs = useProspectRuns(onRunFinished);
  const [searchText, setSearchText] = useState(filters.query ?? '');

  const updateParams = useCallback(
    (changes: Record<string, string | null>) => {
      const params = new URLSearchParams(searchParams.toString());
      if (!('page' in changes)) params.delete('page');
      for (const [key, value] of Object.entries(changes)) {
        if (value === null) params.delete(key);
        else params.set(key, value);
      }
      const qs = params.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams]
  );

  const currentQuery = filters.query ?? '';
  useEffect(() => {
    const next = searchText.trim();
    if (next === currentQuery) return;
    const timeout = window.setTimeout(() => updateParams({ q: next || null }), SEARCH_DEBOUNCE_MS);
    return () => window.clearTimeout(timeout);
  }, [searchText, currentQuery, updateParams]);

  const handleRefresh = async () => {
    try {
      await runs.start();
    } catch (err) {
      toast.error(
        err instanceof ApiError && err.status === 503
          ? 'A refresh is not available here.'
          : 'Could not start a check. Try again.'
      );
    }
  };

  const handleStatusChange = async (lead: ProspectLead, status: ProspectLeadStatus) => {
    try {
      await setLeadStatus(lead, status);
    } catch {
      toast.error('Could not update the lead. Try again.');
    }
  };

  const hasFilters = filters.status !== 'new' || filters.signal || filters.source || filters.query;

  let runLine: ReactNode = null;
  if (runs.running) runLine = 'Checking X for new posts…';
  else if (runs.lastFinished) runLine = <RunSummary run={runs.lastFinished} />;
  else if (runs.isLoaded) runLine = 'X has not been checked yet.';

  let emptyMessage = 'No new leads. Refresh to check X now.';
  if (filters.page > 1) emptyMessage = 'No leads on this page.';
  else if (hasFilters) emptyMessage = 'No leads match these filters.';

  return (
    <div>
      <div className="flex flex-col gap-2 tablet:!flex-row tablet:!items-center tablet:!justify-between">
        <p className="text-sm text-gray-600">{runLine}</p>
        <Button
          variant="outlined"
          size="sm"
          className="gap-2"
          disabled={runs.isRunning}
          onClick={handleRefresh}
        >
          {runs.isRunning ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
          ) : (
            <RefreshCw className="h-4 w-4" aria-hidden />
          )}
          {runs.isRunning ? 'Checking X…' : 'Refresh'}
        </Button>
      </div>

      <div className="mt-4 flex flex-wrap items-end gap-x-6 gap-y-3 rounded-lg border border-gray-200 bg-white p-3">
        <ChoicePills
          label="Status"
          value={filters.status}
          choices={STATUS_CHOICES}
          unsetLabel="All"
          onChange={(value) => updateParams({ status: value === 'new' ? null : (value ?? 'all') })}
        />
        <ChoicePills
          label="Signal"
          value={filters.signal}
          choices={SIGNAL_CHOICES}
          unsetLabel="All"
          onChange={(value) => updateParams({ signal: value ?? null })}
        />
        <ChoicePills
          label="Found by"
          value={filters.source}
          choices={SOURCE_CHOICES}
          unsetLabel="All"
          onChange={(value) => updateParams({ source: value ?? null })}
        />
        <ChoicePills<ProspectLeadSort>
          label="Sort"
          value={filters.sort}
          choices={SORT_CHOICES}
          onChange={(value) => updateParams({ sort: value === 'newest' ? 'newest' : null })}
        />
        <Input
          value={searchText}
          onChange={(event) => setSearchText(event.target.value)}
          icon={<Search className="h-4 w-4 text-gray-400" />}
          placeholder="Search leads"
          aria-label="Search leads"
          wrapperClassName="tablet:!w-72"
        />
      </div>

      <div className="mt-4 text-sm text-gray-600">
        {!isLoading && !error && `${count} ${count === 1 ? 'lead' : 'leads'}`}
      </div>

      {error && !isLoading && (
        <div className="flex flex-col items-center gap-3 py-12">
          <p className="text-gray-600">Could not load the leads.</p>
          <Button variant="outlined" size="sm" onClick={() => void reload()}>
            Try again
          </Button>
        </div>
      )}

      {isLoading && (
        <div className="mt-2 space-y-3">
          {[0, 1, 2].map((key) => (
            <div key={key} className="h-44 animate-pulse rounded-lg bg-gray-100" />
          ))}
        </div>
      )}

      {!isLoading && !error && leads.length === 0 && (
        <div className="flex flex-col items-center py-12">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-gray-100">
            <Inbox className="h-8 w-8 text-gray-400" />
          </div>
          <p className="text-gray-600">{emptyMessage}</p>
          {filters.page > 1 && (
            <Button
              variant="outlined"
              size="sm"
              className="mt-3"
              onClick={() => updateParams({ page: null })}
            >
              Back to the first page
            </Button>
          )}
        </div>
      )}

      {!isLoading && !error && leads.length > 0 && (
        <div className="mt-2 space-y-3">
          {leads.map((lead) => (
            <ProspectLeadCard
              key={lead.id}
              lead={lead}
              isSaving={savingIds.has(lead.id)}
              onStatusChange={handleStatusChange}
            />
          ))}
        </div>
      )}

      {!error && pageCount > 1 && (
        <div className="mt-3 flex items-center justify-end gap-2 text-sm text-gray-600">
          <Button
            variant="outlined"
            size="sm"
            disabled={isLoading || filters.page <= 1}
            onClick={() =>
              updateParams({ page: filters.page > 2 ? String(filters.page - 1) : null })
            }
          >
            Previous
          </Button>
          <span>
            Page {filters.page} of {pageCount}
          </span>
          <Button
            variant="outlined"
            size="sm"
            disabled={isLoading || filters.page >= pageCount}
            onClick={() => updateParams({ page: String(filters.page + 1) })}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  );
}
