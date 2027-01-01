import useUserStore from '../vue/store/user.store.ts';

export default class Api {
  static buildOptions(body: unknown, method: string) {
    return {
      method,
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    };
  }

  static logout() {
    const userStore = useUserStore();
    userStore.isLoggedIn = false;
    userStore.clearUserInfo();
    userStore.logout();
  }

  static async fetchAndHandleUnauthorized(url: string, options: RequestInit) {
    const res = await window.fetch(url, options);

    if (res.status >= 500) {
      throw new Error(
        'The server encountered an internal error or misconfiguration and was unable to complete your request. Please try again later!',
      );
    }

    if (res.status === 403 || res.status === 401) {
      this.logout();
    }
    return res;
  }

  static async post(url: string, body?: unknown) {
    const options = this.buildOptions(body, 'POST');
    return this.fetchAndHandleUnauthorized(url, options);
  }

  static async get(url: string) {
    const options = {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    };
    return this.fetchAndHandleUnauthorized(url, options);
  }

  static async patch(url: string, body?: unknown) {
    const options = this.buildOptions(body, 'PATCH');
    return this.fetchAndHandleUnauthorized(url, options);
  }

  static async delete(url: string, body?: unknown) {
    const options = this.buildOptions(body, 'DELETE');
    return this.fetchAndHandleUnauthorized(url, options);
  }
}
