import { useQuery } from '@tanstack/vue-query';
import { api, readResponse } from '../api.ts';

/** The conversations, checked regularly so new messages show up by themselves. */
export function useMessages() {
    return useQuery({
        queryKey: ['messages'],
        refetchInterval: 30_000,
        queryFn: () => readResponse(api.messages.$get()),
    });
}
