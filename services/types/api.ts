// API Infrastructure
export class ApiError extends Error {
  constructor(
    public message: string,
    public status?: number,
    public errors?: Record<string, string[]>
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/**
 * Whether the API turned this request down for good: what it asks for is
 * missing, private or not allowed. A busy API (429), one that fails and one out
 * of reach may well answer in a moment.
 */
export function isDeniedByApi(error: unknown): boolean {
  const status = error instanceof ApiError ? error.status : undefined;
  if (status == null) return false;
  return status >= 400 && status < 500 && status !== 408 && status !== 429;
}
