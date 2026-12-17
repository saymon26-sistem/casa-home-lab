/*
 * Minimapa del recorrido (modo Ultra): planta del piso actual vista desde arriba, con la calle
 * abajo y x hacia la derecha (como se ve la casa desde la calle en el 3D), las puertas con su
 * estado y el jugador con la dirección en la que mira.
 * El fondo de cada piso se dibuja una vez y se guarda; en cada cuadro solo se pintan puertas y jugador.
 */
import { segmentos } from '../calc/geometria3d.js';
import { direccionHoja } from '../calc/puertas.js';

const ANCHO = 8, FONDO = 12, M_PX = 12, MARGEN = 12; // metros del lote · px por metro · margen en px
const COLOR = { social: '#efe2cf', privado: '#dde6ee', bano: '#d5e6e6', serv: '#e4e2de', circ: '#f4f2ee', ext: '#d6e5cc' };

/** Planta (x, y) → píxeles del minimapa (sin el factor de densidad de pantalla). */
export const aMinimapa = (x, y) => ({ X: MARGEN + x * M_PX, Y: MARGEN + (FONDO - y) * M_PX });
export const TAM = { w: ANCHO * M_PX + 2 * MARGEN, h: FONDO * M_PX + 2 * MARGEN };

export function crearMinimapa(canvas, M) {
  const dpr = Math.min(2, devicePixelRatio || 1);
  // El tamaño en pantalla lo da el CSS (.minimapa: más pequeño en celular); aquí solo la resolución.
  canvas.width = TAM.w * dpr; canvas.height = TAM.h * dpr;
  const ctx = canvas.getContext('2d');
  const segs = segmentos(M.WALLS);
  const fondos = {};

  function fondo(n) {
    if (fondos[n]) return fondos[n];
    const c = document.createElement('canvas'); c.width = canvas.width; c.height = canvas.height;
    const g = c.getContext('2d'); g.scale(dpr, dpr);
    g.fillStyle = '#20201fd9'; g.fillRect(0, 0, TAM.w, TAM.h);
    for (const r of M.F[n - 1].rooms) {
      const a = aMinimapa(r.x, r.y + r.h);
      g.fillStyle = COLOR[r.t] || '#eee';
      g.fillRect(a.X, a.Y, r.w * M_PX, r.h * M_PX);
    }
    g.strokeStyle = '#2b2b2b'; g.lineCap = 'square';
    for (const s of segs) {
      if (s.nivel !== n) continue;
      g.lineWidth = s.k === 'int' ? 1.2 : 2.2;
      const p = s.o === 'h' ? [aMinimapa(s.a, s.c), aMinimapa(s.b, s.c)] : [aMinimapa(s.c, s.a), aMinimapa(s.c, s.b)];
      g.beginPath(); g.moveTo(p[0].X, p[0].Y); g.lineTo(p[1].X, p[1].Y); g.stroke();
    }
    g.fillStyle = '#ffffffb3'; g.font = '600 9px system-ui, sans-serif'; g.textAlign = 'center';
    g.fillText('calle', TAM.w / 2, TAM.h - 2);
    return (fondos[n] = c);
  }

  /** @param p jugador {x, y} · dir mirada en planta {x, y} · n piso · puertas lista con apertura */
  function dibujar(p, dir, n, puertas = []) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(fondo(n), 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // Puertas: el vano en blanco y la hoja en madera según qué tan abierta esté.
    for (const q of puertas) {
      if (q.nivel !== n) continue;
      const v = q.o === 'h' ? [aMinimapa(q.a, q.c), aMinimapa(q.b, q.c)] : [aMinimapa(q.c, q.a), aMinimapa(q.c, q.b)];
      ctx.strokeStyle = COLOR.circ; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(v[0].X, v[0].Y); ctx.lineTo(v[1].X, v[1].Y); ctx.stroke();
      const d = direccionHoja(q), h0 = aMinimapa(q.bisagra.x, q.bisagra.y), h1 = aMinimapa(q.bisagra.x + d.x * q.largo, q.bisagra.y + d.y * q.largo);
      ctx.strokeStyle = '#9a6a3c'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(h0.X, h0.Y); ctx.lineTo(h1.X, h1.Y); ctx.stroke();
    }
    // Jugador: cono de visión y punto.
    const j = aMinimapa(p.x, p.y), ang = Math.atan2(-dir.y, dir.x); // en pantalla y crece hacia abajo
    ctx.fillStyle = '#c8402a40';
    ctx.beginPath(); ctx.moveTo(j.X, j.Y); ctx.arc(j.X, j.Y, 26, ang - 0.55, ang + 0.55); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c8402a'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(j.X, j.Y, 4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  return { dibujar };
}
