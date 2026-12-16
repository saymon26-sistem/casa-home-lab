// Revisa que dist/index.html no cargue nada de internet (scripts, estilos, fuentes ni imágenes).
// Los enlaces <a href> a las fuentes de precios sí están permitidos: no se cargan solos.
import { readFileSync, readdirSync } from 'node:fs';

const archivos = readdirSync('dist');
const html = readFileSync('dist/index.html', 'utf8');
const problemas = [];
if (archivos.length !== 1) problemas.push(`dist/ debería tener solo index.html y tiene: ${archivos.join(', ')}`);
const patrones = [
  /<script[^>]+src=["'](?!data:)[^"']+/gi,
  /<link[^>]+href=["'](?:https?:)?\/\/[^"']+/gi,
  /url\(\s*["']?(?:https?:)?\/\/[^)"']+/gi,
  /@import\s+["'](?:https?:)?\/\//gi,
  /<img[^>]+src=["'](?:https?:)?\/\/[^"']+/gi,
];
for (const p of patrones) for (const m of html.matchAll(p)) problemas.push(m[0].slice(0, 120));
if (problemas.length) {
  console.error('✗ dist/index.html depende de archivos externos:\n  ' + problemas.join('\n  '));
  process.exit(1);
}
console.log(`✓ dist/index.html es autónomo (${(html.length / 1024).toFixed(0)} kB): abre sin internet y con doble clic.`);
