/**
 * Data-fetching hook that refetches when the screen gains focus and supports pull-to-refresh.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';

type Mode = 'initial' | 'refresh' | 'silent';

/**
 * Runs an async loader whenever the screen gains focus. Pass a memoised loader
 * (useCallback) so changing filters also triggers a fresh request.
 */
export function useFocusQuery<T>(loader: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const dataRef = useRef<T | null>(null);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const run = useCallback(
    async (mode: Mode) => {
      if (mode === 'refresh') setRefreshing(true);
      if (mode === 'initial' && dataRef.current === null) setLoading(true);

      try {
        const result = await loader();
        if (!mounted.current) return;
        dataRef.current = result;
        setData(result);
        setError(null);
      } catch (caught) {
        if (!mounted.current) return;
        setError(caught instanceof Error ? caught.message : 'Something went wrong.');
      } finally {
        if (mounted.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [loader],
  );

  useFocusEffect(
    useCallback(() => {
      void run(dataRef.current === null ? 'initial' : 'silent');
    }, [run]),
  );

  const refetch = useCallback(() => run('refresh'), [run]);
  const reload = useCallback(() => run('initial'), [run]);

  return {
    data,
    setData,
    error,
    loading,
    refreshing,
    refetch,
    reload,
    refresh: refetch,
  };
}
