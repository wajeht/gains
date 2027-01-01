import { useLocalStorage } from '@vueuse/core';

/** The unit of the plates in the gym. Everything else works with either. */
export function useUnit() {
    return useLocalStorage<'lb' | 'kg'>('gains-unit', 'lb');
}
