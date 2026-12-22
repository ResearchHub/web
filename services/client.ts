import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/app/api/auth/[...nextauth]/auth.config';
import { getSession } from 'next-auth/react';
import { readShared } from './sharedReads';
import { ApiError } from './types';

export class ApiClient {
  private static readonly baseURL = process.env.NEXT_PUBLIC_API_URL;
  private static globalAuthToken: string | null = null;
  private static tokenInitPromise: Promise<string | null> | null = null;

  static setGlobalAuthToken(token: string | null) {
    this.globalAuthToken = token;
    this.tokenInitPromise = null;
  }

  static getGlobalAuthToken(): string | null {
    return this.globalAuthToken;
  }

  private static async getAuthToken() {
    if (typeof window === 'undefined') {
      return this.initializeToken();
    }

    if (this.globalAuthToken) {
      return this.globalAuthToken;
    }

    if (this.tokenInitPromise) {
      return this.tokenInitPromise;
    }

    this.tokenInitPromise = this.initializeToken();
    return this.tokenInitPromise;
  }

  private static async initializeToken(): Promise<string | null> {
    try {
      if (typeof window === 'undefined') {
        const session = await getServerSession(authOptions);
        if (session?.authToken) {
          return session.authToken;
        }
      } else {
        const session = await getSession();
        if (session?.authToken) {
          this.globalAuthToken = session.authToken;
          return session.authToken;
        }
      }
      return null;
    } finally {
      this.tokenInitPromise = null;
    }
  }

  private static isNotFoundError(error: unknown): boolean {
    return error instanceof ApiError && error.status === 404;
  }

  private static logError(error: unknown): void {
    const log = this.isNotFoundError(error) ? console.warn : console.error;
    log('API request failed:', error);
  }

  private static readonly STATUS_MESSAGES: Record<number, string> = {
    400: 'The request was invalid.',
    401: 'Please sign in and try again.',
    403: "You don't have permission to do that.",
    404: 'Not found.',
    409: 'This conflicts with the current state. Refresh and try again.',
    429: 'Too many requests. Please wait and try again.',
  };

  private static messageForStatus(status: number): string {
    if (status >= 500) return 'Something went wrong on our end. Please try again.';
    return this.STATUS_MESSAGES[status] ?? 'Request failed.';
  }

  /**
   * Message from a parsed error body: a bare list (DRF `ValidationError("...")`),
   * `error` (string or array), DRF `detail`, or `message`.
   */
  private static messageFromBody(body: Record<string, any>): string | null {
    if (Array.isArray(body) && typeof body[0] === 'string' && body[0]) return body[0];
    if (Array.isArray(body.error) && typeof body.error[0] === 'string' && body.error[0]) {
      return body.error[0];
    }
    if (typeof body.error === 'string' && body.error.trim()) return body.error;
    if (typeof body.detail === 'string' && body.detail.trim()) return body.detail;
    if (typeof body.message === 'string' && body.message.trim()) return body.message;
    return null;
  }

  /**
   * Builds an ApiError from a non-2xx response. Handles empty bodies, HTML error pages,
   * and JSON bodies; falls back to a message based on the HTTP status.
   */
  private static async toApiError(response: Response): Promise<ApiError> {
    const text = await response.text().catch(() => '');
    let body: Record<string, any> = {};
    if (text) {
      try {
        const parsed = JSON.parse(text);
        if (parsed && typeof parsed === 'object') body = parsed;
      } catch {
        // Not JSON (for example an HTML error page); use the status-based message.
      }
    }
    const message = this.messageFromBody(body) ?? this.messageForStatus(response.status);
    return new ApiError(message, response.status, body as Record<string, string[]>);
  }

  private static async getHeaders(method: string) {
    const headers: Record<string, string> = {
      Accept: 'application/json',
    };

    if (method !== 'GET') {
      headers['Content-Type'] = 'application/json';
    }

    const authToken = await this.getAuthToken();
    if (authToken) {
      headers['Authorization'] = `Token ${authToken}`;
    } else if (typeof window !== 'undefined') {
      console.warn('No auth token available for request');
    }

    return headers;
  }

  private static getFetchOptions(
    method: string = 'GET',
    headers: Record<string, string>,
    body?: any
  ): RequestInit {
    if (body instanceof FormData) {
      // Remove Content-Type header for FormData to let browser set it with boundary
      const formDataHeaders = { ...headers };
      delete formDataHeaders['Content-Type'];

      return {
        method,
        headers: formDataHeaders,
        mode: 'cors',
        cache: 'no-cache',
        body: body,
      };
    }

    return {
      method,
      headers,
      mode: 'cors',
      cache: 'no-cache',
      body: body ? JSON.stringify(body) : undefined,
    };
  }

  static async getStream(
    path: string,
    options?: { signal?: AbortSignal; accept?: string }
  ): Promise<Response> {
    const headers = await this.getHeaders('GET');
    if (options?.accept) {
      headers['Accept'] = options.accept;
    }
    const url = path.startsWith('http') ? path : `${this.baseURL}${path}`;
    return fetch(url, {
      method: 'GET',
      headers,
      mode: 'cors',
      cache: 'no-cache',
      signal: options?.signal,
    });
  }

  private static async fetchJson<T>(path: string, headers: Record<string, string>): Promise<T> {
    try {
      const url = path.startsWith('http') ? path : `${this.baseURL}${path}`;
      const response = await fetch(url, this.getFetchOptions('GET', headers));

      if (!response.ok) {
        throw await this.toApiError(response);
      }

      return response.json();
    } catch (error) {
      this.logError(error);
      throw error;
    }
  }

  /**
   * Makes an authenticated GET request for endpoints that require authentication.
   * Automatically includes the auth token in the headers. Signed-out pages
   * rendered on the server share their answers for a moment (see `readShared`).
   */
  static async get<T>(path: string): Promise<T> {
    const headers = await this.getHeaders('GET');
    const ask = () => this.fetchJson<T>(path, headers);
    const isSignedOutPage = typeof window === 'undefined' && !headers['Authorization'];
    return isSignedOutPage ? readShared(path, ask) : ask();
  }

  /**
   * Makes an unauthenticated GET request for public endpoints.
   */
  static async getPublic<T>(path: string): Promise<T> {
    return this.fetchJson<T>(path, { Accept: 'application/json' });
  }

  /**
   * Fetches binary data from an API endpoint and returns it as a Blob.
   * Primarily used for downloading files like CSV exports of transactions.
   * Removes Content-Type and Accept headers to properly handle blob responses.
   */
  static async getBlob(path: string): Promise<Blob> {
    try {
      const headers = await this.getHeaders('GET');
      delete headers['Accept']; // Remove Accept header to allow blob response

      const response = await fetch(`${this.baseURL}${path}`, {
        ...this.getFetchOptions('GET', headers),
        headers: headers, // Override headers
      });

      if (!response.ok) {
        throw await this.toApiError(response);
      }

      return response.blob();
    } catch (error) {
      this.logError(error);
      throw error;
    }
  }

  static async post<T>(path: string, body?: any): Promise<T> {
    const headers = await this.getHeaders('POST');
    const response = await fetch(
      `${this.baseURL}${path}`,
      this.getFetchOptions('POST', headers, body)
    );

    if (!response.ok) {
      throw await this.toApiError(response);
    }

    // Try to parse JSON, but don't fail if there's nothing to parse
    // Some endpoints return empty responses,
    // eg when creating a new publication (POST: /api/author/${authorId}/publications/)
    // In this case, the response is an empty object
    try {
      return await response.json();
    } catch (e) {
      // If parsing fails, return an empty object
      return {} as T;
    }
  }

  static async patch<T>(path: string, body?: any): Promise<T> {
    const headers = await this.getHeaders('PATCH');
    const response = await fetch(
      `${this.baseURL}${path}`,
      this.getFetchOptions('PATCH', headers, body)
    );

    if (!response.ok) {
      throw await this.toApiError(response);
    }

    return response.json();
  }

  static async put<T>(path: string, body?: any): Promise<T> {
    const headers = await this.getHeaders('PUT');
    const response = await fetch(
      `${this.baseURL}${path}`,
      this.getFetchOptions('PUT', headers, body)
    );

    if (!response.ok) {
      throw await this.toApiError(response);
    }

    return response.json();
  }

  static async delete<T>(path: string, body?: any): Promise<T> {
    try {
      const headers = await this.getHeaders('DELETE');
      const response = await fetch(
        `${this.baseURL}${path}`,
        this.getFetchOptions('DELETE', headers, body)
      );

      if (!response.ok) {
        throw await this.toApiError(response);
      }

      return response.json();
    } catch (error) {
      this.logError(error);
      throw error;
    }
  }

  static async deleteNoContent(path: string): Promise<void> {
    const headers = await this.getHeaders('DELETE');
    const response = await fetch(`${this.baseURL}${path}`, this.getFetchOptions('DELETE', headers));
    if (!response.ok) {
      throw await this.toApiError(response);
    }
  }
}
