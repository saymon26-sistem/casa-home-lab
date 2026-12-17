/*
 * Puertas interiores que se abren y cierran en el recorrido (modo Ultra). Funciones puras.
 * Cada puerta sale de simbolosAberturas: mismo lado de giro y misma bisagra que el arco de la planta.
 * Coordenadas de planta: un muro 'h' va a lo largo de x en y = c; uno 'v', a lo largo de y en x = c.
 */
import { FH } from '../data/casa.js';
import { simbolosAberturas } from './planos.js';
import { RADIO } from './recorrido.js';

export const ALTO_HOJA = 2.05, GRUESO_HOJA = 0.04;

/** Las puertas interiores de los tres pisos, cerradas. */
export function listaPuertas(M) {
  const out = [];
  for (const n of [1, 2, 3]) {
    for (const s of simbolosAberturas(M, n)) {
      if (s.k !== 'door') continue;
      const ext = s.bisagra === 'b' ? s.b : s.a, otro = s.bisagra === 'b' ? s.a : s.b;
      out.push({
        id: `${n}-${s.o}-${s.c}-${s.a}`, nivel: n, o: s.o, c: s.c, a: s.a, b: s.b, lado: s.lado,
        bisagra: s.o === 'h' ? { x: ext, y: s.c } : { x: s.c, y: ext },
        // Dirección de la hoja cerrada: de la bisagra hacia el otro extremo del vano.
        cerrada: s.o === 'h' ? { x: Math.sign(otro - ext), y: 0 } : { x: 0, y: Math.sign(otro - ext) },
        largo: s.b - s.a - 0.02, z0: (n - 1) * FH, apertura: 0,
      });
    }
  }
  return out;
}

/**
 * Dirección de la hoja (vector unitario en planta, desde la bisagra) para una apertura de 0 a 1.
 * Abierta (1) queda perpendicular al muro, hacia el lado de giro.
 */
export function direccionHoja(p, apertura = p.apertura) {
  const abierta = p.o === 'h' ? { x: 0, y: p.lado } : { x: p.lado, y: 0 };
  const ang = (apertura * Math.PI) / 2;
  // Rota la dirección cerrada hacia la abierta (sentido según el producto cruz).
  const giro = Math.sign(p.cerrada.x * abierta.y - p.cerrada.y * abierta.x) || 1;
  const c = Math.cos(ang * giro), s = Math.sin(ang * giro);
  return { x: p.cerrada.x * c - p.cerrada.y * s, y: p.cerrada.x * s + p.cerrada.y * c };
}

/** Caja de colisión de la hoja cerrada; las puertas abiertas no bloquean. */
export function colisionPuerta(p) {
  if (p.apertura > 0.05) return null;
  const g = GRUESO_HOJA / 2;
  return p.o === 'h'
    ? { x0: p.a, x1: p.b, y0: p.c - g, y1: p.c + g, z0: p.z0, z1: p.z0 + ALTO_HOJA }
    : { x0: p.c - g, x1: p.c + g, y0: p.a, y1: p.b, z0: p.z0, z1: p.z0 + ALTO_HOJA };
}

/** Colisiones de todas las puertas cerradas. */
export const colisionesPuertas = puertas => puertas.map(colisionPuerta).filter(Boolean);

/** ¿El jugador (cilindro de radio RADIO) estorba para cerrar la puerta? Revisa todo el barrido de la hoja. */
export function estorba(p, j) {
  if (Math.abs(j.z - p.z0) > 1) return false;
  const dx = j.x - p.bisagra.x, dy = j.y - p.bisagra.y;
  return Math.hypot(dx, dy) < p.largo + RADIO + 0.05 && dentroDelBarrido(p, dx, dy);
}
function dentroDelBarrido(p, dx, dy) {
  // El barrido es el cuarto de círculo entre la hoja cerrada y la abierta (con margen del radio).
  const c = p.cerrada, a = direccionHoja(p, 1);
  const enC = dx * c.x + dy * c.y, enA = dx * a.x + dy * a.y;
  return enC > -RADIO && enA > -RADIO;
}

/**
 * La puerta más cercana al jugador hacia donde mira (a menos de `alcance` m y en su piso).
 * @param j posición {x, y, z} · dir dirección de la mirada en planta {x, y}
 */
export function puertaAlFrente(puertas, j, dir, alcance = 1.8) {
  let mejor = null, dMin = Infinity;
  for (const p of puertas) {
    if (Math.abs(j.z - p.z0) > 1.2) continue;
    const m = p.o === 'h' ? { x: (p.a + p.b) / 2, y: p.c } : { x: p.c, y: (p.a + p.b) / 2 };
    const dx = m.x - j.x, dy = m.y - j.y, d = Math.hypot(dx, dy);
    if (d > alcance || d < 1e-6) continue;
    if ((dx * dir.x + dy * dir.y) / d < 0.35) continue; // tiene que estar más o menos al frente
    if (d < dMin) { dMin = d; mejor = p; }
  }
  return mejor;
}
