import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const contentBuilderSource = fileURLToPath(
  new URL('../../packages/react/src/index.ts', import.meta.url),
);

export default defineConfig({
  plugins: [react()],
  resolve: {
    // En desarrollo/CI el demo consume el código fuente del paquete del monorepo;
    // los consumidores externos usan dist/ vía exports.
    alias: { '@conexys/content-builder': contentBuilderSource },
  },
  server: {
    // Escucha en todas las interfaces para poder abrir la demo desde otro
    // equipo de la misma red (Vite muestra la URL «Network» al arrancar).
    host: true,
    port: 5173,
    strictPort: false,
  },
  build: {
    target: 'es2022',
  },
});
