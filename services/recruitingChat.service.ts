import { ApiClient } from './client';
import type { ChatCreateInit, ChatTransport } from './chatTransport';
import { WS_ROUTES } from './websocket';
import type { AgentChatListItem, CancelTurnResponse, SendMessageResponse } from '@/types/agentChat';
import type { GenerationRequest } from '@/types/agentModels';
import {
  RECRUITING_LIMIT_CODES,
  toRecruitingFiltersApi,
  transformRecruitingFilterOptions,
  transformRecruitingFiltersSave,
  transformRecruitingInstitutionMatch,
  transformRecruitingList,
  transformRecruitingListSummary,
  transformRecruitingPerson,
  transformRecruitingPersonFeedback,
  transformRecruitingRefillStart,
  type RecruitingChatApi,
  type RecruitingFilterOptionsApi,
  type RecruitingFilters,
  type RecruitingFiltersSaveApi,
  type RecruitingInstitutionMatch,
  type RecruitingInstitutionMatchApi,
  type RecruitingListApi,
  type RecruitingListSummaryApi,
  type RecruitingPersonApi,
  type RecruitingPersonFeedback,
  type RecruitingPersonFeedbackApi,
  type RecruitingRefillStartApi,
  type TransformedRecruitingFilterOptions,
  type TransformedRecruitingFiltersSave,
  type TransformedRecruitingList,
  type TransformedRecruitingListSummary,
  type TransformedRecruitingPerson,
  type TransformedRecruitingRefillStart,
} from '@/types/recruiting';

const BASE_PATH = '/api/research_ai/recruiting/chats/';
const INSTITUTIONS_PATH = '/api/research_ai/recruiting/institutions/';
const FILTER_OPTIONS_PATH = '/api/research_ai/recruiting/filter-options/';
const FEEDBACK_PATH = '/api/research_ai/recruiting/feedback/';

type ChatId = string | number;

/**
 * REST layer for Scientist Finder. A recruiting chat is one search: it
 * has the assistant chat's routes and shapes (kept raw, see
 * `types/agentChat.ts`), plus one ranked list of researchers that can be
 * read, trimmed by hand, and exported as CSV.
 */
export class RecruitingChatService {
  // ---- chats ----

  /** The user's searches, newest activity first. */
  static async listChats(): Promise<AgentChatListItem[]> {
    const response = await ApiClient.get<{ chats: AgentChatListItem[] }>(BASE_PATH);
    return response.chats ?? [];
  }

  static async createChat(init?: ChatCreateInit): Promise<RecruitingChatApi> {
    return ApiClient.post<RecruitingChatApi>(BASE_PATH, init?.title ? { title: init.title } : {});
  }

  static async getChat(chatId: ChatId, options?: { live?: boolean }): Promise<RecruitingChatApi> {
    const suffix = options?.live ? '?activity=live' : '';
    return ApiClient.get<RecruitingChatApi>(`${BASE_PATH}${chatId}/${suffix}`);
  }

  static async sendMessage(
    chatId: ChatId,
    message: string,
    generation?: GenerationRequest,
    fileIds: number[] = []
  ): Promise<SendMessageResponse> {
    return ApiClient.post<SendMessageResponse>(`${BASE_PATH}${chatId}/messages/`, {
      message,
      ...generation,
      ...(fileIds.length > 0 && { file_ids: fileIds }),
    });
  }

  static async renameChat(
    chatId: ChatId,
    title: string
  ): Promise<{ conversation_id: number; title: string }> {
    return ApiClient.patch(`${BASE_PATH}${chatId}/`, { title });
  }

  static async cancelTurn(chatId: ChatId): Promise<CancelTurnResponse> {
    return ApiClient.post<CancelTurnResponse>(`${BASE_PATH}${chatId}/cancel/`);
  }

  /** Deletes the search, its chat and its list. Refused (409) while a turn runs. */
  static async deleteChat(chatId: ChatId): Promise<void> {
    await ApiClient.deleteNoContent(`${BASE_PATH}${chatId}/`);
  }

  // ---- the list ----

  static async getList(chatId: ChatId): Promise<TransformedRecruitingList> {
    const raw = await ApiClient.get<RecruitingListApi>(`${BASE_PATH}${chatId}/list/`);
    return transformRecruitingList(raw);
  }

  /**
   * Takes one person off the list for good: the agent cannot add them back.
   * Returns the list's new summary; 404 when they are not on it.
   */
  static async removePerson(
    chatId: ChatId,
    openalexId: string
  ): Promise<TransformedRecruitingListSummary> {
    const raw = await ApiClient.delete<RecruitingListSummaryApi>(
      `${BASE_PATH}${chatId}/list/people/${encodeURIComponent(openalexId)}/`
    );
    return transformRecruitingListSummary(raw);
  }

  /**
   * Starts looking up one listed person's email in the background (202) and
   * returns them as they now stand (`emailStatus` `searching`). When the
   * lookup finishes the list's version bumps and the chat socket says so.
   * Throws `ApiError` 403 (`recruiting_pass_required`) for an account without
   * the pass, 404 when they are not on the list, 429 when today's AI budget
   * is used up or (`email_lookup_busy`) too many lookups are already running.
   */
  static async findEmail(chatId: ChatId, openalexId: string): Promise<TransformedRecruitingPerson> {
    const raw = await ApiClient.post<RecruitingPersonApi>(
      `${BASE_PATH}${chatId}/list/people/${encodeURIComponent(openalexId)}/email/`
    );
    return transformRecruitingPerson(raw);
  }

  // ---- feedback ----

  /**
   * Saves the recruiter's feedback on one listed person, replacing any they
   * gave before; with no verdict and no comment it is cleared. Returns it as
   * saved (null once cleared). It goes to the ResearchHub team and changes
   * nothing about the list. Throws `ApiError` 404 when they are not on the
   * list, 400 for a comment that is too long.
   */
  static async savePersonFeedback(
    chatId: ChatId,
    openalexId: string,
    feedback: RecruitingPersonFeedback
  ): Promise<RecruitingPersonFeedback | null> {
    const raw = await ApiClient.put<{ feedback?: RecruitingPersonFeedbackApi | null }>(
      `${BASE_PATH}${chatId}/list/people/${encodeURIComponent(openalexId)}/feedback/`,
      { verdict: feedback.verdict ?? '', comment: feedback.comment }
    );
    return transformRecruitingPersonFeedback(raw?.feedback);
  }

  /**
   * Sends the ResearchHub team a note: about the search `chatId`, or about
   * the tool as a whole without one. Throws `ApiError` 400 for an empty or
   * too long comment, 404 for a search that is not the user's.
   */
  static async sendFeedback(comment: string, chatId: number | null = null): Promise<void> {
    await ApiClient.post(FEEDBACK_PATH, {
      comment,
      ...(chatId != null && { conversation_id: chatId }),
    });
  }

  /** The list as the server's CSV, best fit first. */
  static async exportCsv(chatId: ChatId): Promise<Blob> {
    return ApiClient.getBlob(`${BASE_PATH}${chatId}/list/export/`);
  }

  // ---- filters ----

  /**
   * Replaces the search's filters. The server drops everyone who fails them
   * from the list at once, writes the change into the chat, and (budget
   * allowing) starts what refills the list: a background job, or for an older
   * search one turn (`refill` says which, or why not). Throws `ApiError` 403
   * (`pass_required`) for an account that may not change filters, 409
   * (`turn_running`) while a turn runs, 400 for a value it does not accept.
   */
  static async saveFilters(
    chatId: ChatId,
    filters: RecruitingFilters
  ): Promise<TransformedRecruitingFiltersSave> {
    const raw = await ApiClient.put<RecruitingFiltersSaveApi>(
      `${BASE_PATH}${chatId}/filters/`,
      toRecruitingFiltersApi(filters)
    );
    return transformRecruitingFiltersSave(raw);
  }

  /**
   * Tries again to refill the list, after a refill that failed or never ran.
   * Answers as `saveFilters` does (202). Throws `ApiError` 403
   * (`recruiting_pass_required`) without the pass, 409 (`turn_running`) while
   * a turn runs, 429 when today's AI budget is used up.
   */
  static async retryRefill(chatId: ChatId): Promise<TransformedRecruitingRefillStart> {
    const raw = await ApiClient.post<RecruitingRefillStartApi>(`${BASE_PATH}${chatId}/refill/`);
    return transformRecruitingRefillStart(raw);
  }

  /** Institutions whose name matches `query` (at least 2 characters), for the pickers; at most 10. */
  static async searchInstitutions(query: string): Promise<RecruitingInstitutionMatch[]> {
    const raw = await ApiClient.get<{ results?: RecruitingInstitutionMatchApi[] }>(
      `${INSTITUTIONS_PATH}?q=${encodeURIComponent(query)}`
    );
    return (raw.results ?? [])
      .filter((match) => typeof match?.id === 'string' && match.id !== '')
      .map(transformRecruitingInstitutionMatch);
  }

  /** The countries the location filter accepts, its shortcuts and its named regions. */
  static async getFilterOptions(): Promise<TransformedRecruitingFilterOptions> {
    const raw = await ApiClient.get<RecruitingFilterOptionsApi>(FILTER_OPTIONS_PATH);
    return transformRecruitingFilterOptions(raw);
  }
}

/**
 * The chat hooks' transport for recruiting chats. One object for the life of
 * the app: the hooks reset whenever their transport's identity changes.
 */
export const recruitingChatTransport: ChatTransport = {
  key: 'recruiting',
  listChats: () => RecruitingChatService.listChats(),
  createChat: (init) => RecruitingChatService.createChat(init),
  getChat: (chatId, options) => RecruitingChatService.getChat(chatId, options),
  sendMessage: (chatId, message, generation, fileIds) =>
    RecruitingChatService.sendMessage(chatId, message, generation, fileIds),
  renameChat: (chatId, title) => RecruitingChatService.renameChat(chatId, title),
  cancelTurn: (chatId) => RecruitingChatService.cancelTurn(chatId),
  socketUrl: (chatId) => WS_ROUTES.RECRUITING_CHAT(chatId),
  deleteChat: (chatId) => RecruitingChatService.deleteChat(chatId),
  // A free account's limits refuse the message, not the chat.
  refusalCodes: new Set(Object.values(RECRUITING_LIMIT_CODES)),
};
