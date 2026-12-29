import { defineConfig } from 'vite';

export default defineConfig({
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
