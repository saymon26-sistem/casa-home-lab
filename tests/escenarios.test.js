// Escenarios de acabados básico, medio y premium.
import { describe, it, expect } from 'vitest';
import { crearModelo } from '../src/calc/modelo.js';
import { escenario, preciosEscenario, compararEscenarios } from '../src/calc/escenarios.js';
import { ESCENARIOS, CAPS_ESCENARIO } from '../src/data/precios.js';

const M = crearModelo();
const comp = compararEscenarios(M, M.P0, M.M0, M.IND0);
const por = id => comp.find(c => c.id === id);

describe('escenarios de acabados', () => {
  it('el medio es el presupuesto de referencia', () => {
    expect(por('medio').total).toBeCloseTo(M.budget(M.P0, M.M0, M.IND0).total, 6);
    expect(preciosEscenario(M.ITEMS, M.P0, escenario('medio'))).toEqual(M.P0);
  });
  it('básico < medio < premium en total y por m²', () => {
    expect(por('basico').total).toBeLessThan(por('medio').total);
    expect(por('medio').total).toBeLessThan(por('premium').total);
    expect(por('basico').m2).toBeLessThan(por('premium').m2);
  });
  it('solo cambian pisos, carpintería y aparatos', () => {
    for (const e of ESCENARIOS) {
      const p = preciosEscenario(M.ITEMS, M.P0, e);
      for (const i of M.ITEMS) if (!CAPS_ESCENARIO.includes(i.cap)) expect(p[i.id], i.id).toBe(M.P0[i.id]);
    }
  });
  it('cada precio de un escenario corresponde a un ítem de esos capítulos', () => {
    for (const e of ESCENARIOS) for (const id of Object.keys(e.precios)) {
      const it2 = M.ITEMS.find(i => i.id === id);
      expect(it2, id).toBeTruthy();
      expect(CAPS_ESCENARIO).toContain(it2.cap);
    }
  });
  it('un precio editado fuera de esos capítulos se conserva al cambiar de escenario', () => {
    const p = preciosEscenario(M.ITEMS, { ...M.P0, con: 500000 }, escenario('premium'));
    expect(p.con).toBe(500000);
  });
  it('un id desconocido cae en el medio', () => expect(escenario('xx').id).toBe('medio'));
});
