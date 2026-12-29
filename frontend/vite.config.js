import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The backend runs on PORT (default 5000). We proxy /api there so cookies
// (with credentials) are sent same-origin from the dev server.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: process.env.VITE_BACKEND_URL || 'http://localhost:5000',
        changeOrigin: true,
        secure: false,
      },
    },
  },
});
