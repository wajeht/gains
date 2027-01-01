<script setup lang="ts">
import AppLogo from '@/components/AppLogo.vue';
import ThemeButton from '@/components/ThemeButton.vue';
import { Button } from '@/components/ui/button';
import { useAccount } from '@/composables/useAccount.ts';

const account = useAccount();
</script>
<template>
    <div class="flex min-h-dvh flex-col">
        <header class="bg-background/90 sticky top-0 z-40 border-b backdrop-blur">
            <div class="frame flex h-14 items-center gap-2">
                <RouterLink to="/" class="mr-auto flex items-center gap-2 text-lg font-semibold"
                    ><AppLogo class="size-7" />Gains</RouterLink
                >
                <ThemeButton />
                <Button as-child>
                    <RouterLink v-if="account" to="/sessions">Open app</RouterLink>
                    <RouterLink v-else to="/login">Sign in</RouterLink>
                </Button>
            </div>
        </header>
        <main class="frame flex-1 py-8"><RouterView /></main>
        <footer class="text-muted-foreground border-t text-sm">
            <nav aria-label="Footer" class="frame flex flex-wrap gap-x-6 gap-y-2 py-6">
                <RouterLink to="/help">Help</RouterLink>
                <RouterLink to="/docs/api">API</RouterLink>
                <RouterLink to="/privacy">Privacy</RouterLink>
                <RouterLink to="/terms">Terms</RouterLink>
                <a href="https://github.com/wajeht/gains" target="_blank" rel="noreferrer"
                    >GitHub</a
                >
            </nav>
        </footer>
    </div>
</template>
