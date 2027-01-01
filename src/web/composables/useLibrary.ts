import { useQuery } from '@tanstack/vue-query';
import { api, readResponse } from '../api.ts';

export function useBlocks() {
    return useQuery({ queryKey: ['blocks'], queryFn: () => readResponse(api.blocks.$get()) });
}

export function useCategories() {
    return useQuery({
        queryKey: ['categories'],
        queryFn: () => readResponse(api.categories.$get()),
    });
}

export function useExercises() {
    return useQuery({
        queryKey: ['exercises'],
        queryFn: () => readResponse(api.exercises.$get()),
    });
}
