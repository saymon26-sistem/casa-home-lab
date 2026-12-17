/* Corte longitudinal A-A' en SVG: sale de cortar las cajas del 3D (ver src/calc/planos.js). */
import { FH, SLAB, ESCALERA } from '../data/casa.js';
import { corteLongitudinal } from '../calc/planos.js';
import { $, fmt } from './formato.js';
import { botonesExportar } from './exportar.js';

const RELLENO = {
  losa: 'fill="var(--ink)" fill-opacity=".78"',
  muro: 'fill="var(--ink)"',
  peldano: 'fill="var(--ink)" fill-opacity=".78"',
  vidrio: 'fill="var(--glass)" stroke="var(--ink)" stroke-width=".012"',
  carpinteria: 'fill="#9a6a3c"',
};

export function initCorte(M) {
  const C = corteLongitudinal(M);
  const largo = 12;
  const tope = Math.ceil(C.alto * 10) / 10;
  let s = '';
  // Terreno: línea de tierra y relleno bajo el piso 1.
  s += `<rect x="-0.6" y="0" width="${largo + 1.2}" height=".45" fill="var(--serv)"/>`;
  s += `<line x1="-0.6" y1="0" x2="${largo + 0.6}" y2="0" stroke="var(--ink)" stroke-width=".05"/>`;
  // Espacios cortados, con su color de fondo y nombre.
  for (const e of C.espacios) {
    const z = (e.n - 1) * FH;
    // En la caja de escalera el nombre va sobre el descanso del frente, no sobre los peldaños.
    const yt = e.escalera ? (e.y0 + ESCALERA.y0) / 2 : (e.y0 + e.y1) / 2;
    s += `<text x="${yt}" y="${-(z + 1.25)}" font-size=".3" font-weight="700" text-anchor="middle" fill="var(--ink)">${e.nombre}</text>`;
  }
  // Piezas cortadas: losas, muros, peldaños, vidrios y carpintería.
  for (const p of [...C.piezas].sort((a, b) => (a.tipo === 'vidrio') - (b.tipo === 'vidrio'))) {
    s += `<rect x="${p.y0}" y="${-p.z1}" width="${p.y1 - p.y0}" height="${p.z1 - p.z0}" ${RELLENO[p.tipo]}/>`;
  }
  // Niveles a la izquierda.
  const niveles = [...C.niveles, tope].filter((v, i, a) => a.indexOf(v) === i);
  for (const z of niveles) {
    s += `<line x1="-1.3" y1="${-z}" x2="-0.2" y2="${-z}" stroke="var(--muted)" stroke-width=".02"/>`;
    s += `<path d="M-0.9 ${-z}l-.12 -.18h.24z" fill="var(--muted)"/>`;
    s += `<text x="-1.35" y="${-z + 0.1}" font-size=".28" text-anchor="end" fill="var(--muted)">N ${z ? '+' : '±'}${fmt(z, 2)}</text>`;
  }
  // Cotas de altura a la derecha: piso a piso y losa.
  const xc = largo + 0.55;
  s += `<line x1="${xc}" y1="0" x2="${xc}" y2="${-C.niveles[C.niveles.length - 1]}" stroke="var(--muted)" stroke-width=".02"/>`;
  for (let i = 0; i < C.niveles.length - 1; i++) {
    const a = C.niveles[i], b = C.niveles[i + 1];
    s += `<line x1="${xc - 0.1}" y1="${-a}" x2="${xc + 0.1}" y2="${-a}" stroke="var(--muted)" stroke-width=".02"/>`;
    s += `<text x="${xc + 0.18}" y="${-(a + b) / 2 + 0.1}" font-size=".26" fill="var(--muted)">${fmt(b - a, 2)}</text>`;
  }
  s += `<line x1="${xc - 0.1}" y1="${-C.niveles[C.niveles.length - 1]}" x2="${xc + 0.1}" y2="${-C.niveles[C.niveles.length - 1]}" stroke="var(--muted)" stroke-width=".02"/>`;
  // Cota horizontal y extremos.
  s += `<line x1="0" y1="1.0" x2="${largo}" y2="1.0" stroke="var(--muted)" stroke-width=".02"/>`;
  for (const y of [0, largo]) s += `<line x1="${y}" y1=".9" x2="${y}" y2="1.1" stroke="var(--muted)" stroke-width=".02"/>`;
  s += `<text x="${largo / 2}" y="1.4" font-size=".28" text-anchor="middle" fill="var(--muted)">${fmt(largo, 2)}</text>`;
  s += `<text x="0" y=".8" font-size=".24" fill="var(--muted)">Fachada · calle</text>`;
  s += `<text x="${largo}" y=".8" font-size=".24" text-anchor="end" fill="var(--muted)">Lindero posterior</text>`;
  s += `<text x="${largo / 2}" y="${-(tope + 0.45)}" font-size=".32" font-weight="700" text-anchor="middle" fill="var(--brick)">Corte A-A'</text>`;
  const svg = $('corteSvg');
  svg.setAttribute('viewBox', `-2.9 ${-(tope + 0.9)} ${largo + 4.4} ${tope + 2.5}`);
  svg.innerHTML = s;
  $('corteNota').textContent = `Plano vertical en x = ${fmt(C.x, 2)} m, mirando hacia el garaje. Losas de ${fmt(SLAB * 100, 0)} cm, ` +
    `altura de piso a piso de ${fmt(FH, 2)} m y escalera de ${C.piezas.filter(p => p.tipo === 'peldano').length} peldaños cortados.`;
  botonesExportar($('corteExport'), svg, () => ({ titulo: "Corte longitudinal A-A'", archivo: 'corte-a-a' }));
}
