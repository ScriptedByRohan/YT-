import axios from 'axios';

const baseURL = import.meta.env.VITE_API_URL || '';

const client = axios.create({
  baseURL,
  withCredentials: true, // send the HTTP-only session cookie
  headers: { 'Content-Type': 'application/json' },
});

// Normalize errors so components can read e.response?.data?.error.
client.interceptors.response.use(
  (res) => res,
  (err) => {
    const message =
      err.response?.data?.error || err.message || 'Network error. Is the backend running?';
    const code = err.response?.data?.code;
    err.uiMessage = message;
    err.code = code;
    return Promise.reject(err);
  }
);

export default client;
