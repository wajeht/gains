import { QueryCache, QueryClient, queryOptions } from '@tanstack/vue-query';
import { api, readResponse, type ApiError } from './api.ts';

export const accountQuery = queryOptions({
    queryKey: ['account'],
    staleTime: Infinity,
    queryFn: async () => (await readResponse(api.auth.me.$get())).user,
});

export const queryClient: QueryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
    queryCache: new QueryCache({ onError: handleError }),
});

/** Once a sign-in has ended, nothing that was loaded with it may stay. */
export function handleError(error: ApiError) {
    if (error.status === 401) forgetAccount();
}

export function forgetAccount() {
    queryClient.setQueryData(accountQuery.queryKey, null);
    queryClient.removeQueries({ predicate: ({ queryKey }) => queryKey[0] !== 'account' });
}
