<script setup lang="ts">
import { inject, ref, watch } from 'vue';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { confirmKey } from '@/composables/useConfirm.ts';

const confirm = inject(confirmKey);
// Keeps the text while the dialog fades out.
const shown = ref(confirm?.question.value);
watch(
    () => confirm?.question.value,
    (question) => {
        if (question) shown.value = question;
    },
);
</script>
<template>
    <AlertDialog :open="!!confirm?.question.value" @update:open="!$event && confirm?.answer(false)">
        <AlertDialogContent>
            <AlertDialogHeader>
                <AlertDialogTitle>{{ shown?.title }}</AlertDialogTitle>
                <AlertDialogDescription>{{ shown?.message }}</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction variant="destructive" @click="confirm?.answer(true)">{{
                    shown?.action
                }}</AlertDialogAction>
            </AlertDialogFooter>
        </AlertDialogContent>
    </AlertDialog>
</template>
