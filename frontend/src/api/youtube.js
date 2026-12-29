import client from './client.js';

export const youtubeApi = {
  // Get a YouTube authorization URL and redirect the browser to it.
  async beginConnect() {
    const { data } = await client.get('/api/youtube/connect');
    if (data.url) window.location.href = data.url;
    return data;
  },
  async status() {
    const { data } = await client.get('/api/youtube/status');
    return data;
  },
  async preview() {
    const { data } = await client.get('/api/youtube/preview');
    return data;
  },
  async disconnect() {
    const { data } = await client.post('/api/youtube/disconnect');
    return data;
  },
  async refresh() {
    const { data } = await client.post('/api/youtube/refresh');
    return data;
  },
};
