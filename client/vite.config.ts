import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // Requests to /api are passed on to the Express server.
    proxy: { '/api': 'http://127.0.0.1:4000' },
  },
});