import type { Router } from 'vue-router';
import { defineStore } from 'pinia';
import { isMobile } from '@utils/helpers.ts';

import useAppStore from './app.store.ts';

interface StoreUser {
  role: string | null;
  id: number | null;
  username: string | null;
  email: string | null;
  first_name: string | null;
  last_name: string | null;
  weight: number | null;
  profile_picture_url: string | null;
  bio: string;
  birth_date: string;
}

declare module 'pinia' {
  interface PiniaCustomProperties {
    router: Router;
  }
}

function removeAllModal() {
  // close all modals but the one you want to open
  const modals = document.querySelectorAll('.modal');
  modals.forEach((modal) => {
    let currentModal = bootstrap.Modal.getInstance(modal);
    if (currentModal) currentModal.hide();
  });
}

const useUserStore = defineStore('user', {
  state: () => {
    return {
      isLoggedIn: false,
      youtubeConnected: null as boolean | null, // null until the server has answered
      user: {
        role: null,
        id: null,
        username: null,
        email: null,
        first_name: null,
        last_name: null,
        weight: null,
        profile_picture_url: null,
        // optional, so left empty: a null makes the profile page ask for it
        bio: '',
        birth_date: '',
      } as StoreUser,
    };
  },
  actions: {
    async checkAuthentication() {
      try {
        const appStore = useAppStore();
        const res = await window.fetch(`/api/v1/users/check-authentication`);
        if (res.status === 401 || res.status === 403) {
          this.isLoggedIn = false;
          this.clearUserInfo();
          removeAllModal();
          appStore.loading = false;
          this.redirectToLogin();
        } else if (res.ok) {
          const { data } = await res.json();
          this.youtubeConnected = data[0].youtube_connected;
        }
      } catch (e) {
        this.isLoggedIn = false;
        this.clearUserInfo();
      }
    },
    setUserInfo({
      id,
      username,
      email,
      first_name,
      last_name,
      weight,
      profile_picture_url,
      bio,
      role,
    }: Omit<StoreUser, 'birth_date'>) {
      this.user.id = id;
      this.user.username = username;
      this.user.email = email;
      this.user.first_name = first_name;
      this.user.last_name = last_name;
      this.user.profile_picture_url = profile_picture_url;
      this.user.weight = weight;
      this.user.bio = bio ?? '';
      this.user.role = role;
    },
    clearUserInfo() {
      this.user.id = null;
      this.user.username = null;
      this.user.role = null;
      this.user.email = null;
      this.user.first_name = null;
      this.user.last_name = null;
      this.user.weight = null;
      this.user.profile_picture_url = null;
      this.user.bio = '';
      this.user.birth_date = '';
    },
    /** Public pages stay open; only pages that need an account send the user to log in. */
    async redirectToLogin() {
      await this.router.isReady();
      if (!this.router.currentRoute.value.meta.requiredAuth) return;
      this.router.push(isMobile() ? '/dashboard/login' : '/login');
    },
    logout() {
      const appStore = useAppStore();
      this.isLoggedIn = false;
      this.clearUserInfo();
      removeAllModal();
      appStore.loading = false;
      this.redirectToLogin();
    },
  },
  persist: {
    storage: window.localStorage,
    pick: ['isLoggedIn', 'user'],
  },
});

export default useUserStore;
