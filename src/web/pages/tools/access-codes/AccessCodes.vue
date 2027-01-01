<script setup lang="ts">
import { useQuery } from '@tanstack/vue-query';
import { Eye, EyeOff, Plus, Trash2 } from '@lucide/vue';
import { ref, watch } from 'vue';
import { api, readResponse } from '@/api.ts';
import EmptyState from '@/components/EmptyState.vue';
import FormDialog from '@/components/FormDialog.vue';
import FormField from '@/components/FormField.vue';
import PageHeader from '@/components/PageHeader.vue';
import QueryState from '@/components/QueryState.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useConfirm } from '@/composables/useConfirm.ts';
import { useSave } from '@/composables/useSave.ts';

const confirm = useConfirm();
const { save, busy } = useSave();
const shown = ref<number>();
const adding = ref(false);
const name = ref('');
const code = ref('');
const codes = useQuery({
    queryKey: ['access-codes'],
    queryFn: () => readResponse(api['access-codes'].$get()),
});

watch(adding, () => {
    name.value = '';
    code.value = '';
});

async function addCode() {
    const json = { name: name.value, code: code.value };
    const added = await save(() => api['access-codes'].$post({ json }), 'Code added');
    if (added) adding.value = false;
}

async function removeCode(id: number, label: string) {
    const confirmed = await confirm({
        title: `Delete ${label}?`,
        message: 'You can’t get this code back.',
        action: 'Delete code',
    });
    if (!confirmed) return;
    await save(
        () => api['access-codes'][':id'].$delete({ param: { id: String(id) } }),
        'Code deleted',
    );
}
</script>
<template>
    <PageHeader title="Access codes" :back="{ label: 'Tools', to: '/tools' }">
        The door and locker codes of your gyms. Only you can see them.
        <template #actions
            ><Button @click="adding = true"><Plus />Add code</Button></template
        >
    </PageHeader>
    <QueryState v-slot="{ data }" :query="codes">
        <EmptyState v-if="!data.length" title="No codes yet" />
        <ul v-else class="divide-y rounded-lg border">
            <li v-for="row in data" :key="row.id" class="flex items-center gap-2 py-2 pr-2 pl-4">
                <div class="min-w-0 flex-1">
                    <p class="text-muted-foreground text-sm wrap-anywhere">{{ row.name }}</p>
                    <p class="font-mono text-lg wrap-anywhere">
                        {{ shown === row.id ? row.code : '••••' }}
                    </p>
                </div>
                <Button
                    variant="ghost"
                    size="icon"
                    :aria-label="`${shown === row.id ? 'Hide' : 'Show'} ${row.name}`"
                    @click="shown = shown === row.id ? undefined : row.id"
                    ><EyeOff v-if="shown === row.id" /><Eye v-else
                /></Button>
                <Button
                    variant="ghost"
                    size="icon"
                    :aria-label="`Delete ${row.name}`"
                    @click="removeCode(row.id, row.name)"
                    ><Trash2
                /></Button>
            </li>
        </ul>
    </QueryState>
    <FormDialog
        v-model:open="adding"
        title="Add an access code"
        action="Add code"
        :busy="busy"
        @submit="addCode"
    >
        <FormField v-slot="{ id }" label="Name">
            <Input :id="id" v-model="name" required maxlength="80" placeholder="Front door" />
        </FormField>
        <FormField v-slot="{ id }" label="Code">
            <Input :id="id" v-model="code" required maxlength="80" autocomplete="off" />
        </FormField>
    </FormDialog>
</template>
