import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  const { WORKLOAD_PROXY_TARGET } = loadEnv(mode, process.cwd(), 'WORKLOAD_PROXY_TARGET');

  return {
    plugins: [react()],
    server: {
      proxy: WORKLOAD_PROXY_TARGET
        ? { '/api': { target: WORKLOAD_PROXY_TARGET, changeOrigin: true } }
        : undefined,
    },
  };
});
