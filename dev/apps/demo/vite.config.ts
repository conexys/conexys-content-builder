import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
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
