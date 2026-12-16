import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// La app compilada debe abrir sin internet y con doble clic (file://).
// Los módulos ES externos no cargan desde file://, así que todo (JS, CSS y fuentes)
// se empaqueta dentro de un solo dist/index.html.
export default defineConfig({
  base: './',
  plugins: [viteSingleFile()],
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 2000,
  },
  test: {
    include: ['tests/**/*.test.js'],
  },
});
