<script setup lang="ts">
import { ref, watch } from 'vue';
import { api } from '@/api.ts';
import FormDialog from '@/components/FormDialog.vue';
import FormField from '@/components/FormField.vue';
import { Input } from '@/components/ui/input';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { useSave } from '@/composables/useSave.ts';
import type { AdminUser } from '@/types.ts';

/** Without a user this adds a new one. */
const props = defineProps<{ user?: AdminUser }>();
const open = defineModel<boolean>('open', { required: true });
const { save, busy } = useSave();
const form = ref({ email: '', username: '', firstName: '', lastName: '' });
const role = ref<AdminUser['role']>('user');

watch(open, (isOpen) => {
    if (!isOpen) return;
    const { email = '', username = '', firstName = '', lastName = '' } = props.user ?? {};
    form.value = { email, username, firstName, lastName };
    role.value = props.user?.role ?? 'user';
});

async function submit() {
    const { user } = props;
    const saved = await save(
        () =>
            user
                ? api.admin.users[':id'].$patch({
                      param: { id: String(user.id) },
                      json: { ...form.value, role: role.value },
                  })
                : api.admin.users.$post({ json: form.value }),
        user ? 'User saved' : 'User added',
    );
    if (saved) open.value = false;
}
</script>
<template>
    <FormDialog
        v-model:open="open"
        :title="user ? 'Edit user' : 'New user'"
        :text="user ? '' : 'They can sign in with the Google account of this email.'"
        :action="user ? 'Save' : 'Add user'"
        :busy="busy"
        @submit="submit"
    >
        <FormField v-slot="{ id }" label="Email">
            <Input :id="id" v-model="form.email" type="email" required />
        </FormField>
        <FormField v-slot="{ id }" label="Username">
            <Input :id="id" v-model="form.username" required minlength="3" maxlength="30" />
        </FormField>
        <div class="grid grid-cols-2 gap-4">
            <FormField v-slot="{ id }" label="First name">
                <Input :id="id" v-model="form.firstName" maxlength="80" />
            </FormField>
            <FormField v-slot="{ id }" label="Last name">
                <Input :id="id" v-model="form.lastName" maxlength="80" />
            </FormField>
        </div>
        <FormField v-if="user" v-slot="{ id }" label="Role">
            <NativeSelect :id="id" v-model="role" class="w-full">
                <NativeSelectOption value="user">User</NativeSelectOption>
                <NativeSelectOption value="admin">Admin</NativeSelectOption>
            </NativeSelect>
        </FormField>
    </FormDialog>
</template>
