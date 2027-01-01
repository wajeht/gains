<script setup lang="ts">
import useAppStore from '../../store/app.store.ts';

const appStore = useAppStore();

const props = defineProps({
  message: String,
});
</script>

<template>
  <div
    style="
      position: fixed;
      z-index: 10;
      top: 80px;
      right: 17px;
      font-size: 0.7rem;
      width: fit-content;
    "
    class="toast show align-items-center bg-success bg-opacity-75 text-white border-0"
    role="alert"
  >
    <div class="d-flex">
      <div class="toast-body">{{ props.message }}</div>
      <button
        @click="appStore.clearToast()"
        type="button"
        class="btn-close btn-close-white me-2 m-auto"
        data-bs-dismiss="toast"
        aria-label="Close"
      ></button>
    </div>
  </div>
</template>
