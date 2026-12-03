import { defineConfig } from 'vite';

/** Chemins relatifs à la racine du paquet (racine Vite, là où le script `build` s'exécute). */
const entry = (file: string): string => `src/${file}`;

/** `vite build` : ESM (index + auto). `vite build --mode umd` : bundle `<script>` qui déclare le Web Component. */
export default defineConfig(({ mode }) => ({
  build: {
    emptyOutDir: mode !== 'umd',
    sourcemap: true,
    target: 'es2020',
    lib:
      mode === 'umd'
        ? {
            entry: entry('auto.ts'),
            name: 'LithaCoffeeLoader',
            formats: ['umd' as const],
            fileName: () => 'litha-coffee-loader.umd.cjs',
          }
        : {
            entry: { index: entry('index.ts'), auto: entry('auto.ts') },
            formats: ['es' as const],
          },
  },
}));
