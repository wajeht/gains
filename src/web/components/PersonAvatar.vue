<script setup lang="ts">
import { personName } from '@/format.ts';
import type { Person } from '@/types.ts';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';

defineProps<{ person: Person }>();
</script>
<template>
    <Avatar>
        <AvatarImage
            v-if="person.pictureUrl"
            :src="person.pictureUrl"
            alt=""
            referrerpolicy="no-referrer"
        />
        <AvatarFallback>{{ personName(person).charAt(0).toUpperCase() }}</AvatarFallback>
    </Avatar>
</template>
