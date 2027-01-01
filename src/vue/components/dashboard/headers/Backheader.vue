<template>
  <div
    id="back-header"
    style="height: 64px"
    class="container sticky-top d-flex justify-content-between align-items-center bg-white border-bottom py-3 gap-3"
  >
    <!-- back -->
    <span role="button" @click="$router.back()" class="link-secondary">
      <h5 class="m-0 p-0 d-flex justify-content-center align-items-center gap-2">
        <font-awesome-icon icon="angle-left" class="p-0 m-0" />
        {{ previousPageName }}
      </h5>
    </span>
  </div>
</template>

<script lang="ts">
import { capitalizeAWord } from '@utils/helpers.ts';

export default {
  data() {
    return {
      previousPageName: '',
    };
  },
  created() {
    const back = this.$router.options.history.state.back as string | null;
    // opened directly, so name the parent page
    const name = back == null ? this.$route.fullPath.split('/').at(-2) : back.split('/').at(-1);
    this.previousPageName = capitalizeAWord(name!);
  },
};
</script>
