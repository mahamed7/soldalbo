// Polling that runs only while the screen is focused (SYSTEM_ARCHITECTURE §6), plus a refetch
// when the admin comes back to the screen.
import { useCallback, useRef } from 'react';
import { useFocusEffect, useIsFocused } from 'expo-router';

/** refetchInterval for React Query: `ms` while focused, otherwise off. */
export function useFocusPolling(ms: number): number | false {
  const focused = useIsFocused();
  return focused ? ms : false;
}

/** Calls refetch when the screen regains focus (not on the first focus: the query loads then). */
export function useRefetchOnFocus(refetch: () => unknown) {
  const first = useRef(true);
  useFocusEffect(
    useCallback(() => {
      if (first.current) {
        first.current = false;
        return;
      }
      void refetch();
    }, [refetch]),
  );
}
