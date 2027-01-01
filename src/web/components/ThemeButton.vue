<script setup lang="ts">
import { Moon, Sun } from '@lucide/vue';
import { useColorMode } from '@vueuse/core';
import { Button } from '@/components/ui/button';

const theme = useColorMode();
</script>
<template>
    <Button
        variant="ghost"
        size="icon"
        :aria-label="theme === 'dark' ? 'Use light mode' : 'Use dark mode'"
        @click="theme = theme === 'dark' ? 'light' : 'dark'"
        ><Sun v-if="theme === 'dark'" /><Moon v-else
    /></Button>
</template>
