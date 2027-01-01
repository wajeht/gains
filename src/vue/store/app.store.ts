import { defineStore } from 'pinia';

const useAppStore = defineStore('app', {
  state: () => {
    return {
      loading: false,
      numberOfSessionsPerWeek: 4,
      toast: {
        toggle: false,
        message: '',
      },
      darkMode: false,
      community: false,
      unit: {
        toggle: true,
        label: 'lbs',
      },
      appVersion: null as string | null,
      redirect_url: '',
    };
  },
  getters: {
    unitLabel(): string {
      return this.unit.toggle === true ? 'lbs.' : 'kg.';
    },
  },
  actions: {
    changeTheme() {
      this.darkMode = !this.darkMode;
    },
    changeUnit() {
      this.unit.toggle = !this.unit.toggle;
    },
    clearToast() {
      this.toast.toggle = false;
      this.toast.message = '';
    },
    showToast(message: string) {
      this.toast.toggle = true;
      this.toast.message = message;

      // clear after 5 sec
      setTimeout(() => {
        this.clearToast();
      }, 5000);
    },
  },
  persist: {
    storage: window.localStorage,
    // redirect_url has to survive the trip to Google
    pick: [
      'numberOfSessionsPerWeek',
      'unit',
      'appVersion',
      'community',
      'darkMode',
      'redirect_url',
    ],
  },
});

export default useAppStore;
