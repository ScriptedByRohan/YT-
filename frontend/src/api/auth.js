import client from './client.js';

export const authApi = {
  // Get a Google login URL and redirect the browser to it.
  async beginLogin() {
    const { data } = await client.get('/api/auth/google');
    if (data.url) window.location.href = data.url;
    return data;
  },
  async me() {
    const { data } = await client.get('/api/auth/me');
    return data.user;
  },
  async logout() {
    const { data } = await client.post('/api/auth/logout');
    return data;
  },
  async meta() {
    const { data } = await client.get('/api/meta');
    return data;
  },
};
