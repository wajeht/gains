<script setup lang="ts">
import FormField from './FormField.vue';
import { Input } from './ui/input';

defineProps<{ label: string; hint?: string }>();
defineOptions({ inheritAttrs: false });
const value = defineModel<number | null>({ required: true });
</script>
<template>
    <FormField v-slot="{ id }" :label="label" :hint="hint">
        <Input
            :id="id"
            type="number"
            inputmode="decimal"
            v-bind="$attrs"
            :model-value="value ?? ''"
            @update:model-value="value = $event === '' ? null : Number($event)"
        />
    </FormField>
</template>
