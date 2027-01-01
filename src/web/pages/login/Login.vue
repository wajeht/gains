<script setup lang="ts">
import { useTitle } from '@vueuse/core';
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import AppLogo from '@/components/AppLogo.vue';
import GoogleIcon from '@/components/GoogleIcon.vue';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';

useTitle('Sign in · Gains');
const errors: Record<string, string> = {
    cancelled: 'You cancelled the sign-in. Try again when you’re ready.',
    expired: 'That sign-in took too long. Please try again.',
    unverified: 'Google hasn’t verified your email yet. Verify it with Google, then try again.',
    failed: 'Google couldn’t sign you in. Please try again.',
};
const route = useRoute();
const error = computed(() => errors[String(route.query.error)]);
const signInUrl = computed(() => {
    const { next } = route.query;
    const target = typeof next === 'string' ? next : '/';
    return '/api/auth/google?' + new URLSearchParams({ next: target }).toString();
});
</script>
<template>
    <div class="mx-auto grid max-w-sm justify-items-center gap-6 py-12 text-center">
        <AppLogo class="size-14" />
        <div class="grid gap-2">
            <h1 class="text-2xl font-semibold tracking-tight">Sign in to Gains</h1>
            <p class="text-muted-foreground">New here? This creates your account too.</p>
        </div>
        <Alert v-if="error" variant="destructive" class="text-left">
            <AlertDescription>{{ error }}</AlertDescription>
        </Alert>
        <Button as-child variant="outline" size="lg" class="w-full">
            <a :href="signInUrl"><GoogleIcon class="size-4.5" />Continue with Google</a>
        </Button>
        <p class="text-muted-foreground text-sm [&_a]:underline [&_a]:underline-offset-4">
            By continuing, you agree to the <RouterLink to="/terms">terms</RouterLink> and the
            <RouterLink to="/privacy">privacy policy</RouterLink>.
        </p>
    </div>
</template>
