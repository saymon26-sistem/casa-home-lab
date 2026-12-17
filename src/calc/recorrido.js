/*
 * Movimiento del recorrido en primera persona (funciones puras).
 * El jugador es un cilindro de radio RADIO: choca con las cajas de colisión que se cruzan
 * con su cuerpo (de la rodilla a la cabeza), así puede subir la escalera sin chocar con los peldaños.
 */
import { FH } from '../data/casa.js';
import { alturaSuelo, escalera, espacioEn } from './geometria3d.js';

export const RADIO = 0.2;
const CUERPO = [0.3, 1.8];          // franja del cuerpo sobre el piso que choca
const LIMITES = { x0: -4, x1: 12, y0: -5, y1: 16 }; // el lote y su entorno

/**
 * @param colision cajas fijas · dinamica() devuelve cajas que cambian (p. ej. puertas cerradas)
 */
export function crearRecorrido(colision, esc = escalera(), dinamica = null) {
  const choca = (x, y, z) => {
    if (x < LIMITES.x0 || x > LIMITES.x1 || y < LIMITES.y0 || y > LIMITES.y1) return true;
    const za = z + CUERPO[0], zb = z + CUERPO[1];
    for (const c of dinamica ? [...colision, ...dinamica()] : colision) {
      if (c.z1 <= za || c.z0 >= zb) continue;
      const px = Math.max(c.x0, Math.min(x, c.x1)), py = Math.max(c.y0, Math.min(y, c.y1));
      const dx = x - px, dy = y - py;
      if (dx * dx + dy * dy < RADIO * RADIO) return true;
    }
    return false;
  };

  /** Mueve deslizando contra los muros; devuelve la nueva posición {x, y, z}. */
  const mover = (p, dx, dy) => {
    let { x, y, z } = p;
    // Pasos cortos para no atravesar muros delgados con un paso grande.
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 0.05));
    for (let i = 0; i < n; i++) {
      if (!choca(x + dx / n, y, z)) x += dx / n;
      if (!choca(x, y + dy / n, z)) y += dy / n;
      z = alturaSuelo(x, y, z, esc);
    }
    return { x, y, z };
  };

  /** Piso (1, 2 o 3) en el que está el jugador según su altura. */
  const nivel = z => Math.min(3, Math.max(1, Math.round(z / FH) + 1));

  return { choca, mover, nivel };
}

/** Espacio en el que está el jugador. */
export const espacioJugador = (F, p) => espacioEn(F, Math.min(3, Math.max(1, Math.round(p.z / FH) + 1)), p.x, p.y);

/**
 * Puntos de llegada de «Entrar a la casa» y de los botones «Ir al piso N», derivados de la geometría:
 * la entrada queda justo detrás de la puerta principal y cada piso arranca en el centro de su hall.
 */
export function puntosLlegada({ F, OP }) {
  const main = OP.find(o => o.k === 'main');
  const entrada = { x: main.fx + main.w / 2, y: 0.35, z: 0, mira: '+y' };
  const hall = n => {
    const r = F[n - 1].rooms.find(r => r.t === 'circ' && !r.st);
    return { x: r.x + r.w / 2, y: r.y + r.h / 2, z: (n - 1) * FH, mira: '-y' };
  };
  return { entrada, 1: entrada, 2: hall(2), 3: hall(3) };
}
