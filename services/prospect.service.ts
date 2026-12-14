import { ApiClient } from './client';
import {
  transformProspectPeoplePage,
  transformProspectRun,
  transformProspectRunsState,
  transformProspectWatchlistAccount,
  transformProspectWatchlistAddResult,
  type ProspectLeadFilters,
  type ProspectLeadStatus,
  type ProspectPeoplePage,
  type ProspectRun,
  type ProspectRunsState,
  type ProspectWatchlistAccount,
  type ProspectWatchlistAddResult,
} from '@/types/prospect';

const BASE_PATH = '/api/research_ai/prospects';

/** Leads found on X, the watchlist of accounts read, and the job that reads X (moderators only). */
export class ProspectService {
  /**
   * One page of the people with leads matching `filters`, each with those
   * leads; an unset filter is left out so it means all.
   */
  static async getPeople(filters: ProspectLeadFilters): Promise<ProspectPeoplePage> {
    const params = new URLSearchParams({ sort: filters.sort, page: String(filters.page) });
    if (filters.status) params.set('status', filters.status);
    if (filters.signal) params.set('signal', filters.signal);
    if (filters.source) params.set('source', filters.source);
    if (filters.query) params.set('q', filters.query);
    const raw = await ApiClient.get<any>(`${BASE_PATH}/people/?${params}`);
    return transformProspectPeoplePage(raw);
  }

  /** Gives every lead by this person the status. */
  static async updatePersonStatus(username: string, status: ProspectLeadStatus): Promise<void> {
    await ApiClient.patch<any>(`${BASE_PATH}/people/${encodeURIComponent(username)}/`, { status });
  }

  /** Every account on the watchlist, sorted by handle. */
  static async getWatchlist(): Promise<ProspectWatchlistAccount[]> {
    const raw = await ApiClient.get<any>(`${BASE_PATH}/watchlist/`);
    return (raw?.results ?? []).map(transformProspectWatchlistAccount);
  }

  /**
   * Adds X accounts by handle, with or without `@`. One request adds what it
   * can: the result names the handles already on the watchlist and the entries
   * that are not handles.
   */
  static async addToWatchlist(
    handles: string[],
    note?: string
  ): Promise<ProspectWatchlistAddResult> {
    const body = note ? { handles, note } : { handles };
    const raw = await ApiClient.post<any>(`${BASE_PATH}/watchlist/`, body);
    return transformProspectWatchlistAddResult(raw);
  }

  static async removeFromWatchlist(accountId: number): Promise<void> {
    await ApiClient.deleteNoContent(`${BASE_PATH}/watchlist/${accountId}/`);
  }

  /** The run in progress, if any, and the last one that finished. */
  static async getRuns(): Promise<ProspectRunsState> {
    const raw = await ApiClient.get<any>(`${BASE_PATH}/runs/`);
    return transformProspectRunsState(raw);
  }

  /** Starts a run, or returns the one already running. */
  static async startRun(): Promise<ProspectRun> {
    const raw = await ApiClient.post<any>(`${BASE_PATH}/runs/`);
    return transformProspectRun(raw.run);
  }
}
