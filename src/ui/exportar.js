/*
 * Exporta un plano (SVG del DOM) a un archivo SVG o PNG con rótulo: nombre, escala 1:50, autor y fecha.
 * Todo se hace en el navegador, sin internet. Los colores salen siempre en versión clara (papel).
 */
export const AUTOR = 'Simon Hurtado';
export const PROYECTO = 'Casa Home Lab · lote 8 × 12 m';
const ESCALA = 50;            // 1:50 → 1 m del plano = 20 mm en el papel
const MM_POR_M = 1000 / ESCALA;
const DPI_PNG = 200;
const FUENTE = "'Schibsted Grotesk', Arial, sans-serif";

/** Valor claro de una variable CSS: de light-dark(a, b) toma a. */
function colorClaro(nombre) {
  const v = getComputedStyle(document.documentElement).getPropertyValue('--' + nombre).trim();
  const m = v.match(/^light-dark\(\s*([^,]+?)\s*,/);
  return m ? m[1] : (v || '#000');
}

const escXml = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/** Fecha en formato dd/mm/aaaa. */
export const fechaHoy = (d = new Date()) =>
  `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;

/**
 * Arma el SVG autónomo del plano con su rótulo.
 * @param {SVGSVGElement} svg plano en pantalla (con viewBox en metros)
 * @param {{titulo:string}} meta
 */
export function componerPlano(svg, { titulo }, fecha = fechaHoy()) {
  // baseVal viene en float32: se redondea para que el archivo quede limpio.
  const r3 = v => Math.round(v * 1000) / 1000;
  const vb = svg.viewBox.baseVal;
  const [x, y, w, h] = [vb.x, vb.y, vb.width, vb.height].map(r3);
  const R = 1.5;                       // alto del rótulo, en metros del dibujo (30 mm en papel)
  const H = h + R;
  // Contenido sin la selección ni el foco de la pantalla; colores resueltos.
  const contenido = svg.innerHTML
    .replace(/ class="room sel"/g, ' class="room"')
    .replace(/var\(--([a-z0-9-]+)\)/gi, (_, n) => colorClaro(n));
  const tinta = colorClaro('ink'), gris = colorClaro('muted');
  const t = (tx, ty, txt, extra = '') => `<text x="${tx}" y="${ty}" ${extra}>${escXml(txt)}</text>`;
  const y0 = y + h + 0.15, alto = R - 0.3;
  // Celdas: título | escala | autor | fecha
  const anchos = [0.40, 0.16, 0.25, 0.19].map(f => f * (w - 0.3));
  const xs = anchos.reduce((acc, a) => [...acc, acc[acc.length - 1] + a], [x + 0.15]);
  let rot = `<rect x="${x + 0.15}" y="${y0}" width="${w - 0.3}" height="${alto}" fill="none" stroke="${tinta}" stroke-width=".03"/>`;
  for (const xi of xs.slice(1, -1)) rot += `<line x1="${xi}" y1="${y0}" x2="${xi}" y2="${y0 + alto}" stroke="${tinta}" stroke-width=".02"/>`;
  const fz = Math.min(0.3, w / 34);
  const etq = (i, a, b) => t(xs[i] + 0.15, y0 + 0.4, a, `font-size="${fz * 0.75}" fill="${gris}"`) +
    t(xs[i] + 0.15, y0 + 0.85, b, `font-size="${fz * 0.9}" font-weight="700" fill="${tinta}"`);
  rot += etq(0, PROYECTO, titulo) + etq(1, 'Escala', '1:50') + etq(2, 'Autor', AUTOR) + etq(3, 'Fecha', fecha);
  // Escala gráfica de 1 m bajo «1:50».
  const ex = xs[1] + 0.15, ey = y0 + 1.0;
  rot += `<rect x="${ex}" y="${ey}" width=".5" height=".07" fill="${tinta}"/><rect x="${ex + 0.5}" y="${ey}" width=".5" height=".07" fill="none" stroke="${tinta}" stroke-width=".015"/>`;
  rot += t(ex + 1.08, ey + 0.08, '1 m', `font-size="${fz * 0.65}" fill="${gris}"`);
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${H}" width="${(w * MM_POR_M).toFixed(1)}mm" height="${(H * MM_POR_M).toFixed(1)}mm" font-family="${FUENTE}">
<title>${escXml(titulo)} · ${escXml(PROYECTO)}</title>
<rect x="${x}" y="${y}" width="${w}" height="${H}" fill="#ffffff"/>
<g>${contenido}</g>
${rot}
</svg>`;
}

function descargar(blob, nombre) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = nombre;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export function exportarSVG(svg, meta) {
  descargar(new Blob([componerPlano(svg, meta)], { type: 'image/svg+xml' }), meta.archivo + '.svg');
}

export async function exportarPNG(svg, meta) {
  const texto = componerPlano(svg, meta);
  const vb = svg.viewBox.baseVal;
  const pxPorM = MM_POR_M / 25.4 * DPI_PNG;
  const ancho = Math.round(vb.width * pxPorM), alto = Math.round((vb.height + 1.5) * pxPorM);
  const url = URL.createObjectURL(new Blob([texto], { type: 'image/svg+xml' }));
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const cv = document.createElement('canvas');
    cv.width = ancho; cv.height = alto;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, ancho, alto);
    ctx.drawImage(img, 0, 0, ancho, alto);
    const blob = await new Promise(r => cv.toBlob(r, 'image/png'));
    descargar(blob, meta.archivo + '.png');
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * Pone los botones «Descargar SVG» y «Descargar PNG» en el contenedor.
 * @param {() => {titulo:string, archivo:string}} meta se pide en cada clic (el plano puede cambiar)
 */
export function botonesExportar(cont, svg, meta) {
  cont.innerHTML = '<button type="button" data-f="svg">Descargar SVG</button><button type="button" data-f="png">Descargar PNG</button><span class="note">Escala 1:50 con rótulo</span>';
  cont.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    (b.dataset.f === 'svg' ? exportarSVG : exportarPNG)(svg, meta());
  });
}
