import { fetchReadme } from './github';
import type { RepoRef } from './types';

const MAX_ENTRIES = 30;

/** Most recently used last. Holds settled text and in-flight requests alike. */
const memory = new Map<string, Promise<string>>();

const keyOf = ({ owner, repo }: RepoRef) => `${owner}/${repo}`.toLowerCase();

/**
 * A repo's README text, from an in-memory LRU or raw.githubusercontent.com.
 * Concurrent calls for the same repo share one request. Not persisted: READMEs
 * can be large and AsyncStorage is small on Android (6 MB by default), and the
 * cached lists matter more.
 */
export function getReadme(ref: RepoRef): Promise<string> {
  const key = keyOf(ref);
  const hit = memory.get(key);
  if (hit) {
    memory.delete(key);
    memory.set(key, hit);
    return hit;
  }
  const p = fetchReadme(ref);
  memory.set(key, p);
  // Failures aren't kept, so the next look retries.
  p.catch(() => memory.get(key) === p && memory.delete(key));
  while (memory.size > MAX_ENTRIES) memory.delete(memory.keys().next().value!);
  return p;
}

/** Start fetching a README in the background; errors are ignored. */
export function prefetchReadme(ref: RepoRef): void {
  getReadme(ref).catch(() => {});
}
