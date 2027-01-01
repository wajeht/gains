<script setup lang="ts">
import { useUnit } from '@/composables/useUnit.ts';
import { ToggleGroup, ToggleGroupItem } from './ui/toggle-group';

const unit = useUnit();
</script>
<template>
    <ToggleGroup
        type="single"
        variant="outline"
        aria-label="Unit"
        :model-value="unit"
        @update:model-value="unit = $event === 'kg' ? 'kg' : 'lb'"
    >
        <ToggleGroupItem value="lb">lb</ToggleGroupItem>
        <ToggleGroupItem value="kg">kg</ToggleGroupItem>
    </ToggleGroup>
</template>
