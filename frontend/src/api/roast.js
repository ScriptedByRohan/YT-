import client from './client.js';

export const roastApi = {
  async generate(intensity) {
    const { data } = await client.post('/api/roast/generate', { intensity });
    return data.roast;
  },
  async history() {
    const { data } = await client.get('/api/roast/history');
    return data.roasts;
  },
  async getOne(id) {
    const { data } = await client.get(`/api/roast/${id}`);
    return data.roast;
  },
  async remove(id) {
    const { data } = await client.delete(`/api/roast/${id}`);
    return data;
  },
  async deleteAllData() {
    const { data } = await client.delete('/api/roast/user/data');
    return data;
  },
};
