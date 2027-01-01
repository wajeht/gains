<script setup lang="ts">
import { ref } from 'vue';
import { api } from '@/api.ts';
import FormDialog from '@/components/FormDialog.vue';
import FormField from '@/components/FormField.vue';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useSave } from '@/composables/useSave.ts';

const { save, busy } = useSave();
const open = ref(false);
const reason = ref('');
const feedback = ref('');
const sure = ref(false);

async function deleteAccount() {
    const deleted = await save(() =>
        api.account.$delete({ json: { reason: reason.value, feedback: feedback.value } }),
    );
    if (deleted) location.assign('/');
}
</script>
<template>
    <Button variant="destructive" @click="open = true">Delete account</Button>
    <FormDialog
        v-model:open="open"
        title="Delete your account?"
        text="This deletes everything you ever put into Gains. Videos stay on your YouTube channel."
        action="Delete my account"
        :busy="busy"
        :disabled="!sure"
        @submit="deleteAccount"
    >
        <FormField v-slot="{ id }" label="Why are you leaving?" hint="You don’t have to answer.">
            <Input :id="id" v-model="reason" maxlength="200" />
        </FormField>
        <FormField v-slot="{ id }" label="What could be better?">
            <Textarea :id="id" v-model="feedback" maxlength="1000" />
        </FormField>
        <label class="flex items-start gap-3">
            <Checkbox v-model="sure" class="mt-0.5" />
            I understand that nobody can bring my data back.
        </label>
    </FormDialog>
</template>
