import AsyncStorage from '@react-native-async-storage/async-storage';

const PREFIX = 'awesome-scroll:';

export async function getJSON<T>(key: string): Promise<T | null> {
  try {
    const raw = await AsyncStorage.getItem(PREFIX + key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export async function setJSON(key: string, value: unknown): Promise<void> {
  try {
    await AsyncStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    // Storage full or unavailable: the app keeps working without persistence.
  }
}

type Cached<T> = { fetchedAt: number; data: T };

/**
 * Return cached data while it's fresh; otherwise load and cache it. If loading
 * fails (e.g. offline), fall back to stale cache so the app still works.
 */
export async function cached<T>(key: string, ttlMs: number, load: () => Promise<T>): Promise<T> {
  const hit = await getJSON<Cached<T>>(`cache:${key}`);
  if (hit && Date.now() - hit.fetchedAt < ttlMs) return hit.data;
  try {
    const data = await load();
    await setJSON(`cache:${key}`, { fetchedAt: Date.now(), data } satisfies Cached<T>);
    return data;
  } catch (err) {
    if (hit) return hit.data;
    throw err;
  }
}

/** Remove every cached list (saved items and seen history are kept). */
export async function clearCache(): Promise<void> {
  const keys = await AsyncStorage.getAllKeys();
  await AsyncStorage.multiRemove(keys.filter((k) => k.startsWith(`${PREFIX}cache:`)));
}
