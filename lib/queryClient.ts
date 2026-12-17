import { QueryClient } from '@tanstack/react-query';
import { api } from './api';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      gcTime: 5 * 60_000,
      refetchOnWindowFocus: false,
      retry: (failureCount, error: any) => {
        const status = error?.status;
        if (status === 401 || status === 403 || status === 404) return false;
        return failureCount < 1;
      },
    },
  },
});

export async function prefetchHomeAndJobs() {
  await Promise.all([
    queryClient.prefetchQuery({
      queryKey: ['mobile-home'],
      queryFn: () => api('/api/mobile/home'),
      staleTime: 60_000,
    }),
    queryClient.prefetchQuery({
      queryKey: ['mobile-jobs', '', '', ''],
      queryFn: () => api('/api/mobile/jobs?page=1&limit=20'),
      staleTime: 60_000,
    }),
  ]).catch(() => {});
}

