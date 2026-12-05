import { DependencyList, useCallback, useEffect, useRef, useState } from 'react';

export function useAsync<T>(fn: () => Promise<T>, deps: DependencyList) {
  const [data, setData] = useState<T | undefined>(undefined);
  const [error, setError] = useState<Error | undefined>(undefined);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const callId = useRef(0);

  const run = useCallback(async (isRefresh: boolean) => {
    const id = ++callId.current;
    isRefresh ? setRefreshing(true) : setLoading(true);
    try {
      const result = await fn();
      if (id === callId.current) {
        setData(result);
        setError(undefined);
      }
    } catch (e) {
      if (id === callId.current) setError(e instanceof Error ? e : new Error(String(e)));
    } finally {
      if (id === callId.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => {
    run(false);
  }, [run]);

  return { data, error, loading, refreshing, refresh: () => run(true), setData };
}
