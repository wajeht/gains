<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import useUserStore from '../../store/user.store.ts';
const userStore = useUserStore();
const route = useRoute();
const router = useRouter();

const searchInput = ref(String(route.query.q ?? ''));

function search() {
  const q = searchInput.value.trim();
  if (q) router.push({ name: 'SearchResults', query: { q } });
}

const computedProfileImage = computed(() => {
  return userStore.user.profile_picture_url ?? `https://dummyimage.com/200x200/bdbdbd/000000.jpg`;
});
</script>
<template>
  <div
    id="dashboard-header"
    class="container sticky-top d-flex justify-content-between align-items-center bg-white border-bottom py-3 gap-3"
  >
    <!-- profile image -->
    <router-link
      :class="{ active: $route.name === 'Profile' }"
      :to="`/dashboard/profile/${userStore.user.username}`"
    >
      <img
        class="rounded-circle"
        width="30"
        height="30"
        :src="computedProfileImage"
        alt="profile-image"
      />
    </router-link>

    <!-- search -->
    <form @submit.prevent="search()" class="flex-grow-1" role="search">
      <input
        v-model="searchInput"
        type="search"
        class="form-control form-control-sm"
        id="search"
        placeholder="Search.."
        aria-label="Search"
        maxlength="100"
      />
    </form>

    <!-- settings -->
    <router-link :class="{ active: $route.name === 'Settings' }" to="/dashboard/settings">
      <font-awesome-icon class="fs-4" icon="gear" />
    </router-link>
  </div>
</template>

<style scoped>
.text-muted {
  color: #8c8c8c;
}

a {
  text-decoration: none;
  color: grey;
}

a:hover {
  color: #191919;
}

.active {
  text-decoration: none;
  color: #191919;
}
</style>
