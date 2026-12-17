// Cronograma de obra y flujo de caja.
import { describe, it, expect } from 'vitest';
import { crearModelo } from '../src/calc/modelo.js';
import { cronograma, flujoCaja } from '../src/calc/cronograma.js';
import { ACTIVIDADES, DIAS_MES } from '../src/data/cronograma.js';

const M = crearModelo();
const B = M.budget(M.P0, M.M0, M.IND0);
const A = cronograma(M.Q, B.caps);
const F = flujoCaja(A, B.total);
const por = id => A.find(a => a.id === id);

describe('cronograma', () => {
  it('tiene una actividad por capítulo del presupuesto', () => {
    expect(A.map(a => a.id).sort()).toEqual(M.CAPS.map(c => c.id).sort());
  });
  it('la duración sale de la cantidad y el rendimiento', () => {
    for (const d of ACTIVIDADES) {
      const a = por(d.cap);
      expect(a.trabajo).toBe(d.fijo + Math.ceil(d.cant(M.Q) / (d.rend * d.cuadrillas)));
      expect(a.dias).toBeGreaterThanOrEqual(a.trabajo);
    }
  });
  it('si la cantidad crece, la actividad dura más', () => {
    const A2 = cronograma({ ...M.Q, vConc: M.Q.vConc * 2 }, B.caps);
    expect(A2.find(a => a.id === 'est').trabajo).toBeGreaterThan(por('est').trabajo);
  });
  it('respeta las dependencias', () => {
    for (const d of ACTIVIDADES.filter(d => d.tras)) {
      const a = por(d.cap), p = por(d.tras);
      expect(a.inicio).toBeGreaterThanOrEqual(p.inicio + Math.round(p.dias * d.desde));
      if (d.desde >= 1) expect(a.inicio).toBeGreaterThanOrEqual(p.fin);
      if (d.cola) expect(a.fin).toBeGreaterThanOrEqual(p.fin + d.cola);
    }
  });
  it('la mampostería no termina antes que la estructura', () => expect(por('mam').fin).toBeGreaterThan(por('est').fin));
  it('la obra dura entre 4 y 9 meses', () => {
    expect(F.dias / DIAS_MES).toBeGreaterThan(4);
    expect(F.dias / DIAS_MES).toBeLessThan(9);
  });
});

describe('flujo de caja', () => {
  it('el acumulado termina en el costo total', () => expect(F.acumulado.at(-1)).toBeCloseTo(B.total, 2));
  it('la suma mensual es el acumulado y nunca baja', () => {
    expect(F.mensual.reduce((s, v) => s + v, 0)).toBeCloseTo(B.total, 2);
    for (let i = 1; i < F.acumulado.length; i++) expect(F.acumulado[i]).toBeGreaterThanOrEqual(F.acumulado[i - 1]);
  });
  it('cubre todos los meses de la obra', () => expect(F.meses).toBe(Math.ceil(F.dias / DIAS_MES)));
});
