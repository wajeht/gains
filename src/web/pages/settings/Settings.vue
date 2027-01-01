<script setup lang="ts">
import { useQuery } from '@tanstack/vue-query';
import { useColorMode } from '@vueuse/core';
import { Download, LogOut } from '@lucide/vue';
import { toast } from 'vue-sonner';
import { api, readResponse } from '@/api.ts';
import PageHeader from '@/components/PageHeader.vue';
import QueryState from '@/components/QueryState.vue';
import { Button } from '@/components/ui/button';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import UnitSwitch from '@/components/UnitSwitch.vue';
import { useAccount } from '@/composables/useAccount.ts';
import { useConfirm } from '@/composables/useConfirm.ts';
import { useSave } from '@/composables/useSave.ts';
import ApiKeys from './ApiKeys.vue';
import DeleteAccount from './DeleteAccount.vue';
import ProfileForm from './ProfileForm.vue';
import SettingsSection from './SettingsSection.vue';

const account = useAccount();
const confirm = useConfirm();
const { save } = useSave();
const { store: theme } = useColorMode();
const themes = [
    { value: 'auto', label: 'System' },
    { value: 'light', label: 'Light' },
    { value: 'dark', label: 'Dark' },
] as const;
const profile = useQuery({
    queryKey: ['profile'],
    queryFn: () => readResponse(api.account.$get()),
});

async function signOut() {
    try {
        await readResponse(api.auth.logout.$post());
    } catch (error) {
        toast.error(error instanceof Error ? error.message : String(error));
        return;
    }
    // A fresh start also clears everything that was loaded.
    location.assign('/');
}

async function removeData() {
    const confirmed = await confirm({
        title: 'Delete your training data?',
        message:
            'This deletes your sessions, blocks, trackers, comments and access codes for good. Your account and exercises stay.',
        action: 'Delete my data',
    });
    if (confirmed) await save(() => api.account.data.$delete(), 'Your training data is deleted');
}
</script>
<template>
    <PageHeader title="Settings" :back="{ label: 'Profile', to: '/people/' + account?.username }">
        {{ account?.email }}
        <template #actions>
            <Button v-if="account?.role === 'admin'" as-child variant="outline"
                ><RouterLink to="/admin">Admin</RouterLink></Button
            >
            <Button variant="outline" @click="signOut"><LogOut />Sign out</Button>
        </template>
    </PageHeader>
    <SettingsSection title="Profile" text="Everyone can see your name, username, bio and weight.">
        <QueryState v-slot="{ data }" :query="profile"><ProfileForm :profile="data" /></QueryState>
    </SettingsSection>
    <SettingsSection title="Display" text="These settings stay on this device.">
        <ToggleGroup v-model="theme" type="single" variant="outline" aria-label="Theme">
            <ToggleGroupItem v-for="{ value, label } in themes" :key="value" :value="value">{{
                label
            }}</ToggleGroupItem>
        </ToggleGroup>
        <UnitSwitch />
    </SettingsSection>
    <SettingsSection title="YouTube" text="Your videos go to your own channel.">
        <p v-if="account?.youtubeConnected" class="text-sm">
            Connected. You can take the access back in your
            <a
                href="https://myaccount.google.com/connections"
                target="_blank"
                rel="noreferrer"
                class="underline underline-offset-4"
                >Google account</a
            >.
        </p>
        <Button as-child variant="outline"
            ><a href="/api/auth/youtube?next=/settings">{{
                account?.youtubeConnected ? 'Connect again' : 'Connect YouTube'
            }}</a></Button
        >
    </SettingsSection>
    <SettingsSection title="API keys" text="Read and change your data from scripts and other apps.">
        <ApiKeys />
        <RouterLink to="/docs/api" class="text-sm underline underline-offset-4"
            >Read the API docs</RouterLink
        >
    </SettingsSection>
    <SettingsSection title="Your data">
        <Button as-child variant="outline"
            ><a href="/api/account/export" download><Download />Download everything</a></Button
        >
        <Button variant="destructive" @click="removeData">Delete training data</Button>
        <DeleteAccount />
    </SettingsSection>
    <SettingsSection title="About">
        <nav aria-label="About" class="flex flex-wrap gap-4 text-sm underline underline-offset-4">
            <RouterLink to="/help">Help</RouterLink>
            <RouterLink to="/privacy">Privacy</RouterLink>
            <RouterLink to="/terms">Terms</RouterLink>
        </nav>
    </SettingsSection>
</template>
