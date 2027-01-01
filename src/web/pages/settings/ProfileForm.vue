<script setup lang="ts">
import { ref } from 'vue';
import { api } from '@/api.ts';
import FormField from '@/components/FormField.vue';
import NumberField from '@/components/NumberField.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useSave } from '@/composables/useSave.ts';
import { calendarDay } from '@/format.ts';
import type { Profile } from '@/types.ts';

const props = defineProps<{ profile: Profile }>();
const { save, busy } = useSave();
const form = ref({ ...props.profile, birthDate: props.profile.birthDate ?? '' });

async function saveProfile() {
    const { username, firstName, lastName, bio, birthDate, weight } = form.value;
    const json = { username, firstName, lastName, bio, birthDate: birthDate || null, weight };
    await save(() => api.account.$patch({ json }), 'Profile saved');
}
</script>
<template>
    <form class="grid w-full gap-5" @submit.prevent="saveProfile">
        <div class="grid grid-cols-2 gap-4">
            <FormField v-slot="{ id }" label="First name">
                <Input :id="id" v-model="form.firstName" maxlength="80" autocomplete="given-name" />
            </FormField>
            <FormField v-slot="{ id }" label="Last name">
                <Input :id="id" v-model="form.lastName" maxlength="80" autocomplete="family-name" />
            </FormField>
        </div>
        <FormField v-slot="{ id }" label="Username">
            <Input
                :id="id"
                v-model="form.username"
                required
                minlength="3"
                maxlength="30"
                autocapitalize="none"
                autocomplete="username"
            />
        </FormField>
        <FormField v-slot="{ id }" label="Bio">
            <Textarea :id="id" v-model="form.bio" maxlength="500" />
        </FormField>
        <div class="grid grid-cols-2 items-end gap-4">
            <NumberField
                v-model="form.weight"
                label="Body weight"
                min="0.1"
                max="2000"
                step="0.1"
            />
            <FormField v-slot="{ id }" label="Birth date">
                <Input
                    :id="id"
                    v-model="form.birthDate"
                    type="date"
                    :max="calendarDay()"
                    autocomplete="bday"
                />
            </FormField>
        </div>
        <Button type="submit" class="justify-self-start" :disabled="busy">Save profile</Button>
    </form>
</template>
