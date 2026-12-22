import { isDeniedByApi } from './types';

/** How long signed-out visitors share one answer. */
const FRESH_MS = 30_000;
/** How old an answer may be when it stands in for an API that is busy or failing. */
const STAND_IN_MS = 60 * 60_000;
const MAX_ANSWERS = 200;

const answers = new Map<string, { value: unknown; at: number }>();
const asking = new Map<string, Promise<unknown>>();

/**
 * What the API answers to signed-out pages, shared between them for a moment
 * in this server's memory.
 *
 * The API limits signed-out calls from one address, and signed-out pages are all
 * rendered from the server's. Everyone who opens a page within `FRESH_MS`
 * shares its calls, and while the API is busy or failing its last good answer
 * stands in.
 *
 * Only for reads made without a token, whose answer depends on `path` alone.
 */
export async function readShared<T>(path: string, ask: () => Promise<T>): Promise<T> {
  const known = answers.get(path);
  const age = known ? Date.now() - known.at : Infinity;
  if (known && age < FRESH_MS) return structuredClone(known.value) as T;

  let answer = asking.get(path);
  if (!answer) {
    answer = ask().finally(() => asking.delete(path));
    asking.set(path, answer);
  }

  try {
    const value = await answer;
    // Newest last, so the first to go is the one asked for longest ago.
    answers.delete(path);
    answers.set(path, { value, at: Date.now() });
    if (answers.size > MAX_ANSWERS) answers.delete(answers.keys().next().value!);
    return structuredClone(value) as T;
  } catch (error) {
    // Missing or private now, whatever it was before.
    if (isDeniedByApi(error)) answers.delete(path);
    else if (known && age < STAND_IN_MS) return structuredClone(known.value) as T;
    throw error;
  }
}
