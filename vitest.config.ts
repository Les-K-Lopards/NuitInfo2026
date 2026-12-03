import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

const rootDir = fileURLToPath(new URL('.', import.meta.url));

/** Alias vers les sources du worktree courant (node_modules peut être partagé par lien symbolique). */
export const workspaceAliases = [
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
];

export default defineConfig({
  resolve: { alias: workspaceAliases },
  test: {
    projects: [
      {
        extends: true,
        plugins: [react()],
        test: {
          name: 'web',
          environment: 'jsdom',
          include: ['apps/web/src/**/*.test.{ts,tsx}'],
          setupFiles: ['apps/web/src/test-setup.ts'],
        },
      },
      {
        extends: true,
        test: {
          name: 'node',
          environment: 'node',
          include: [
            'apps/api/src/**/*.test.ts',
            'packages/*/src/**/*.test.{ts,tsx}',
            'api/**/*.test.ts',
          ],
        },
      },
    ],
    coverage: {
      provider: 'v8',
      include: ['apps/*/src/**/*.{ts,tsx}', 'packages/*/src/**/*.{ts,tsx}', 'api/**/*.ts'],
      exclude: [
        '**/*.test.*',
        '**/*.spec.*',
        '**/test/**',
        '**/tests/**',
        '**/*.d.ts',
        '**/dist/**',
      ],
      reporter: ['text-summary', 'lcov'],
      reportsDirectory: 'coverage',
    },
  },
});
