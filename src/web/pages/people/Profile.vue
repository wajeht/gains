<script setup lang="ts">
import { useQuery } from '@tanstack/vue-query';
import { useTitle } from '@vueuse/core';
import { MessageCircle, Settings, UserMinus } from '@lucide/vue';
import { computed } from 'vue';
import { api, readResponse } from '@/api.ts';
import ActionMenu from '@/components/ActionMenu.vue';
import PersonAvatar from '@/components/PersonAvatar.vue';
import QueryState from '@/components/QueryState.vue';
import SectionTabs from '@/components/SectionTabs.vue';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DropdownMenuItem } from '@/components/ui/dropdown-menu';
import { useSave } from '@/composables/useSave.ts';
import { countText, dateText, numberText, personName } from '@/format.ts';

const props = defineProps<{ username: string }>();
const { save, busy } = useSave();
const person = computed(() => ({ param: { username: props.username } }));
const profile = useQuery({
    queryKey: ['people', () => props.username],
    queryFn: () => readResponse(api.users[':username'].$get(person.value)),
});
const link = computed(() => '/people/' + props.username);
const tabs = computed(() => [
    { to: link.value, label: 'Sessions' },
    { to: link.value + '/videos', label: 'Videos' },
    { to: link.value + '/followers', label: 'Followers' },
    { to: link.value + '/following', label: 'Following' },
]);
useTitle(() => (profile.data.value ? `${personName(profile.data.value)} · Gains` : 'Gains'));

async function changeFollow(follow: boolean) {
    const request = api.users[':username'].follow;
    await save(() => (follow ? request.$put(person.value) : request.$delete(person.value)));
}

async function removeFollower() {
    await save(
        () => api.users[':username'].follower.$delete(person.value),
        'They no longer follow you',
    );
}
</script>
<template>
    <QueryState v-slot="{ data }" :query="profile">
        <header class="mb-6 grid gap-4">
            <div class="flex items-center gap-4">
                <PersonAvatar :person="data" class="size-16 text-xl" />
                <div class="min-w-0 flex-1">
                    <h1 class="truncate text-2xl font-semibold tracking-tight">
                        {{ personName(data) }}
                    </h1>
                    <p class="text-muted-foreground flex flex-wrap items-center gap-2 text-sm">
                        @{{ data.username }}
                        <Badge v-if="data.followsYou" variant="secondary">Follows you</Badge>
                    </p>
                </div>
            </div>
            <p v-if="data.bio" class="wrap-anywhere whitespace-pre-line">{{ data.bio }}</p>
            <p class="text-muted-foreground text-sm">
                {{ countText(data.followers, 'follower') }} ·
                {{ numberText(data.following) }} following<template v-if="data.weight">
                    · {{ numberText(data.weight) }} body weight</template
                >
                · Joined {{ dateText(data.joinedAt) }}
            </p>
            <div class="flex gap-2">
                <Button v-if="data.isSelf" as-child variant="outline"
                    ><RouterLink to="/settings"><Settings />Settings</RouterLink></Button
                >
                <template v-else>
                    <Button
                        :variant="data.isFollowing ? 'outline' : 'default'"
                        :disabled="busy"
                        @click="changeFollow(!data.isFollowing)"
                        >{{ data.isFollowing ? 'Unfollow' : 'Follow' }}</Button
                    >
                    <Button as-child variant="outline"
                        ><RouterLink :to="'/messages/' + data.username"
                            ><MessageCircle />Message</RouterLink
                        ></Button
                    >
                    <ActionMenu v-if="data.followsYou" label="More actions">
                        <DropdownMenuItem @select="removeFollower"
                            ><UserMinus />Remove follower</DropdownMenuItem
                        >
                    </ActionMenu>
                </template>
            </div>
        </header>
        <SectionTabs label="Profile" :tabs="tabs" />
        <RouterView :key="$route.path" :person="data" />
    </QueryState>
</template>
