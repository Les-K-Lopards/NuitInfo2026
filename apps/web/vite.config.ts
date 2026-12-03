import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const rootDir = fileURLToPath(new URL('../../', import.meta.url));
const port = Number(process.env.PORT ?? 5173);
const apiOrigin = process.env.API_ORIGIN ?? `http://localhost:${process.env.API_PORT ?? 8787}`;

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: [
      { find: /^@mnemosyne\/core\/(\w+)$/, replacement: `${rootDir}packages/core/src/$1/index.ts` },
      { find: /^@mnemosyne\/content$/, replacement: `${rootDir}packages/content/src/index.ts` },
      {
        find: /^@k-lopards\/litha-coffee-loader$/,
        replacement: `${rootDir}packages/litha-coffee-loader/src/index.ts`,
      },
      {
        find: /^@k-lopards\/litha-coffee-loader\/([\w-]+)$/,
        replacement: `${rootDir}packages/litha-coffee-loader/src/$1.ts`,
      },
    ],
  },
  server: {
    host: true,
    port,
    strictPort: true,
    proxy: {
      '/api': { target: apiOrigin, changeOrigin: true },
      '/mcp': { target: apiOrigin, changeOrigin: true },
    },
  },
  preview: { host: true, port, strictPort: true },
  build: { outDir: 'dist', sourcemap: false },
});
