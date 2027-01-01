<script setup lang="ts">
import { Pencil, Plus, Trash2 } from '@lucide/vue';
import { ref } from 'vue';
import { api, readResponse } from '@/api.ts';
import ActionMenu from '@/components/ActionMenu.vue';
import PersonAvatar from '@/components/PersonAvatar.vue';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DropdownMenuItem } from '@/components/ui/dropdown-menu';
import { TableCell, TableRow } from '@/components/ui/table';
import { useConfirm } from '@/composables/useConfirm.ts';
import { useSave } from '@/composables/useSave.ts';
import { countText, dateText, personName } from '@/format.ts';
import type { AdminQuery, AdminUser } from '@/types.ts';
import AdminList from './AdminList.vue';
import UserDialog from './UserDialog.vue';

const confirm = useConfirm();
const { save } = useSave();
const open = ref(false);
const edited = ref<AdminUser>();

function openUser(user?: AdminUser) {
    edited.value = user;
    open.value = true;
}

async function removeUser(user: AdminUser) {
    const confirmed = await confirm({
        title: `Delete ${personName(user)}?`,
        message: 'This deletes the account and everything in it for good.',
        action: 'Delete user',
    });
    if (!confirmed) return;
    await save(
        () => api.admin.users[':id'].$delete({ param: { id: String(user.id) } }),
        'User deleted',
    );
}

function load(query: AdminQuery) {
    return readResponse(api.admin.users.$get({ query }));
}
</script>
<template>
    <AdminList name="users" hint="Name, username or email" :load="load">
        <template #actions
            ><Button @click="openUser()"><Plus />User</Button></template
        >
        <template #default="{ row }">
            <TableRow>
                <TableCell class="whitespace-normal">
                    <div class="flex items-center gap-3">
                        <PersonAvatar :person="row" />
                        <div class="min-w-0">
                            <RouterLink
                                :to="'/people/' + row.username"
                                class="font-medium underline-offset-4 hover:underline"
                                >{{ personName(row) }}</RouterLink
                            >
                            <Badge v-if="row.role === 'admin'" variant="secondary" class="ml-2"
                                >Admin</Badge
                            >
                            <p class="text-muted-foreground wrap-anywhere">{{ row.email }}</p>
                        </div>
                    </div>
                </TableCell>
                <TableCell class="text-muted-foreground max-sm:hidden">{{
                    countText(row.sessions, 'session')
                }}</TableCell>
                <TableCell class="text-muted-foreground max-sm:hidden"
                    >Joined {{ dateText(row.createdAt) }}</TableCell
                >
                <TableCell class="w-0 text-right">
                    <ActionMenu :label="`${row.username} actions`">
                        <DropdownMenuItem @select="openUser(row)"><Pencil />Edit</DropdownMenuItem>
                        <DropdownMenuItem variant="destructive" @select="removeUser(row)"
                            ><Trash2 />Delete</DropdownMenuItem
                        >
                    </ActionMenu>
                </TableCell>
            </TableRow>
        </template>
    </AdminList>
    <UserDialog v-model:open="open" :user="edited" />
</template>
