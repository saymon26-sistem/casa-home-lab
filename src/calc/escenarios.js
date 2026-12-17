/* Escenarios de acabados: precios por escenario y comparación de costos (funciones puras). */
import { ESCENARIOS, CAPS_ESCENARIO } from '../data/precios.js';

export const escenario = id => ESCENARIOS.find(e => e.id === id) || ESCENARIOS.find(e => e.id === 'medio');

/**
 * Precios con un escenario aplicado: los ítems de pisos, carpintería y aparatos toman el precio del
 * escenario (o el de referencia si el escenario no lo nombra); los demás conservan el precio actual.
 */
export function preciosEscenario(ITEMS, prices, esc) {
  const out = { ...prices };
  for (const i of ITEMS) if (CAPS_ESCENARIO.includes(i.cap)) out[i.id] = esc.precios[i.id] ?? i.p0;
  return out;
}

/** Costo total, por m² y de los capítulos que cambian, para cada escenario. */
export function compararEscenarios(M, prices, mo, ind) {
  return ESCENARIOS.map(e => {
    const B = M.budget(preciosEscenario(M.ITEMS, prices, e), mo, ind);
    const cap = id => B.caps.find(c => c.id === id).tot;
    return { id: e.id, n: e.n, total: B.total, m2: B.m2, cd: B.cd, pis: cap('pis'), car: cap('car'), apa: cap('apa') };
  });
}
