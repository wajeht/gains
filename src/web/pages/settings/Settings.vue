<script setup lang="ts">
import { LogOut } from '@lucide/vue';
import { useRouter } from 'vue-router';
import { toast } from 'vue-sonner';
import { api, readResponse } from '@/api.ts';
import PageHeader from '@/components/PageHeader.vue';
import { Button } from '@/components/ui/button';
import { useAccount } from '@/composables/useAccount.ts';
import { forgetAccount } from '@/queries.ts';

const router = useRouter();
const account = useAccount();

async function signOut() {
    try {
        await readResponse(api.auth.logout.$post());
    } catch (error) {
        toast.error(error instanceof Error ? error.message : String(error));
        return;
    }
    await router.push('/');
    forgetAccount();
}
</script>
<template>
    <PageHeader title="Settings">{{ account?.email }}</PageHeader>
    <Button variant="outline" @click="signOut"><LogOut />Sign out</Button>
</template>
