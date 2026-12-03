import { useCallback, useEffect, useState } from 'react';

import { loadIndex } from '@/lib/lists';
import type { AwesomeList } from '@/lib/types';

let memo: AwesomeList[] | undefined;

/** The master index of awesome lists, shared between screens. */
export function useIndex() {
  const [lists, setLists] = useState<AwesomeList[] | undefined>(memo);
  const [error, setError] = useState<string>();
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (memo) return;
    let cancelled = false;
    loadIndex()
      .then((data) => {
        memo = data;
        if (!cancelled) setLists(data);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : String(err));
      });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const retry = useCallback(() => {
    setError(undefined);
    setAttempt((n) => n + 1);
  }, []);
  return { lists, error, retry };
}

/** Find a list by `owner/repo` key. */
export function useList(key: string | undefined) {
  const { lists, error, retry } = useIndex();
  return { list: lists?.find((l) => l.key === key?.toLowerCase()), lists, error, retry };
}
