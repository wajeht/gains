<script setup lang="ts">
import { ref, watch } from 'vue';
import { api } from '@/api.ts';
import CheckInFields from '@/components/CheckInFields.vue';
import FormDialog from '@/components/FormDialog.vue';
import FormField from '@/components/FormField.vue';
import NumberField from '@/components/NumberField.vue';
import { Input } from '@/components/ui/input';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { Textarea } from '@/components/ui/textarea';
import { useBlocks } from '@/composables/useLibrary.ts';
import { useSave } from '@/composables/useSave.ts';
import { localTime } from '@/format.ts';
import type { Session } from '@/types.ts';
import type { CheckInValues } from '../../../contracts/training.ts';

/** Without a session this starts a new one. */
const props = defineProps<{ session?: Session; blockId?: number }>();
const emit = defineEmits<{ saved: [id: number] }>();
const open = defineModel<boolean>('open', { required: true });

const { data: blocks } = useBlocks();
const { save, busy } = useSave();
const name = ref('');
const chosenBlock = ref('');
const startedAt = ref('');
const endedAt = ref('');
const rpe = ref<number | null>(null);
const notes = ref('');
const checkIn = ref<CheckInValues>({});

watch(open, (isOpen) => {
    if (!isOpen) return;
    const { session } = props;
    const weekday = new Date().toLocaleDateString(undefined, { weekday: 'long' });
    name.value = session?.name ?? `${weekday} session`;
    chosenBlock.value = String(session?.block?.id ?? props.blockId ?? '');
    startedAt.value = localTime(session?.startedAt);
    endedAt.value = session?.endedAt ? localTime(session.endedAt) : '';
    rpe.value = session?.rpe ?? null;
    notes.value = session?.notes ?? '';
    checkIn.value = { ...session?.checkIn };
});

async function submit() {
    const value = {
        name: name.value,
        blockId: chosenBlock.value ? Number(chosenBlock.value) : null,
        startedAt: new Date(startedAt.value).getTime(),
        checkIn: checkIn.value,
    };
    const { session } = props;
    const saved = session
        ? await save(
              () =>
                  api.sessions[':id'].$patch({
                      param: { id: String(session.id) },
                      json: {
                          ...value,
                          endedAt: endedAt.value ? new Date(endedAt.value).getTime() : null,
                          rpe: rpe.value,
                          notes: notes.value,
                      },
                  }),
              'Session saved',
          )
        : await save(() => api.sessions.$post({ json: value }));
    if (!saved) return;
    open.value = false;
    emit('saved', saved.id);
}
</script>
<template>
    <FormDialog
        v-model:open="open"
        :title="session ? 'Edit session' : 'New session'"
        :action="session ? 'Save' : 'Start session'"
        :busy="busy"
        @submit="submit"
    >
        <FormField v-slot="{ id }" label="Name">
            <Input :id="id" v-model="name" required maxlength="160" />
        </FormField>
        <FormField v-slot="{ id }" label="Block">
            <NativeSelect :id="id" v-model="chosenBlock" class="w-full">
                <NativeSelectOption value="">None</NativeSelectOption>
                <NativeSelectOption
                    v-for="block in blocks"
                    :key="block.id"
                    :value="String(block.id)"
                    >{{ block.name }}</NativeSelectOption
                >
            </NativeSelect>
        </FormField>
        <FormField v-slot="{ id }" label="Started">
            <Input :id="id" v-model="startedAt" type="datetime-local" required />
        </FormField>
        <template v-if="session">
            <FormField v-slot="{ id }" label="Ended" hint="Leave this empty while you’re training.">
                <Input :id="id" v-model="endedAt" type="datetime-local" :min="startedAt" />
            </FormField>
            <NumberField v-model="rpe" label="RPE" min="1" max="10" step="0.5" />
            <FormField v-slot="{ id }" label="Notes">
                <Textarea :id="id" v-model="notes" maxlength="5000" />
            </FormField>
        </template>
        <details class="rounded-md border px-4 py-3" :open="!!session">
            <summary class="cursor-pointer font-medium">How are you today?</summary>
            <p class="text-muted-foreground mt-1 mb-4">Everything here is optional and private.</p>
            <CheckInFields v-model="checkIn" />
        </details>
    </FormDialog>
</template>
