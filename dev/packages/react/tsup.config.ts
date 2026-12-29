import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/index.ts'],
  format: ['esm'],
  target: 'es2022',
  dts: true,
  clean: true,
  sourcemap: true,
  treeshake: true,
  noExternal: [
    '@conexys/content-builder-core',
    '@conexys/content-builder-dom',
    '@conexys/content-builder-schema',
  ],
  external: ['react', 'react-dom', '@dnd-kit/core', 'dompurify', 'zod'],
});
