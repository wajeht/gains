import { useQueryClient } from '@tanstack/vue-query';
import { ref } from 'vue';
import { toast } from 'vue-sonner';
import { readResponse } from '../api.ts';
import { handleError } from '../queries.ts';

/** Sends a change, then reloads what is on the page. */
export function useSave() {
    const cache = useQueryClient();
    const busy = ref(false);

    async function save<T>(
        request: () => Parameters<typeof readResponse<T>>[0],
        message?: string,
    ): Promise<T | undefined> {
        if (busy.value) return;
        busy.value = true;
        try {
            const result = await readResponse(request());
            await cache.invalidateQueries();
            if (message) toast.success(message);
            return result;
        } catch (error) {
            if (!(error instanceof Error)) throw error;
            toast.error(error.message);
            handleError(error);
        } finally {
            busy.value = false;
        }
    }
    return { save, busy };
}
