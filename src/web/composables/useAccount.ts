import { useQuery } from '@tanstack/vue-query';
import { accountQuery } from '../queries.ts';

/** The signed-in person, or null. */
export function useAccount() {
    return useQuery(accountQuery).data;
}
