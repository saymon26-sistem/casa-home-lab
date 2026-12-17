// Cifras de referencia del modelo original (index.html) con los valores por defecto.
import { describe, it, expect } from 'vitest';
import { crearModelo } from '../src/calc/modelo.js';
import { cellsOf, edges, sumL } from '../src/calc/muros.js';
import { area } from '../src/calc/cantidades.js';

const M = crearModelo();
const { Q } = M;
const B = M.budget(M.P0, M.M0, M.IND0);
const Cr = M.credit(B.total, M.FIN0);

describe('cantidades de obra', () => {
  it('área cubierta de 246 m² (96 + 82.5 + 67.5)', () => {
    expect(Q.Acov).toBe(246);
    expect(Q.cov).toEqual({ 1: 96, 2: 82.5, 3: 67.5 });
  });
  it('84.6 m³ de concreto', () => expect(Q.vConc).toBeCloseTo(84.552, 6));
  it('unos 7.532 kg de acero', () => expect(Math.ceil(Q.acero)).toBe(7532));
  it('unos 6.937 bloques', () => expect(Q.bloques).toBeCloseTo(6937.00875, 6));
  it('longitudes de muro', () => {
    expect(Q.Lext).toBe(114);
    expect(Q.Lint).toBe(68.5);
    expect(Q.Lpar).toBe(52.5);
  });
  it('el área de pisos coincide con la suma de los espacios', () => {
    const total = M.ROOMS.reduce((t, r) => t + area(r), 0);
    expect(Q.Apisos).toBeCloseTo(total, 9);
  });
});

describe('muros', () => {
  it('cada piso tiene muros exteriores en todo el frente (y = 0)', () => {
    for (const n of [1, 2, 3]) {
      const frente = M.WALLS[n].filter(w => w.y1 === 0 && w.y2 === 0);
      expect(frente.reduce((t, w) => t + w.L, 0)).toBe(8);
      expect(frente.every(w => w.k === 'ext')).toBe(true);
    }
  });
  it('los espacios del mismo grupo no tienen muro entre sí', () => {
    // Sala y hall (grupo s1) comparten el borde x = 5 entre y = 0 y y = 5.
    const w = M.WALLS[1].filter(s => s.x1 === 5 && s.x2 === 5 && s.y1 < 5);
    expect(w).toHaveLength(0);
  });
  it('edges une tramos colineales', () => {
    const rooms = [{ x: 0, y: 0, w: 8, h: 12, t: 'serv' }];
    const g = cellsOf(rooms);
    const get = (i, j) => (i < 0 || j < 0 || i >= 16 || j >= 24) ? -1 : g[i][j];
    const ws = edges(get, (a, b) => (a === b ? null : 'ext'));
    expect(ws).toHaveLength(4);
    expect(sumL(ws, 'ext')).toBe(40);
  });
});

describe('presupuesto y crédito', () => {
  it('costo directo de $363.5 M', () => expect(B.cd).toBeCloseTo(363461856, 2));
  it('costo total cercano a $450.5 M', () => {
    expect(B.total).toBeCloseTo(450510970.512, 2);
    expect(B.total / 1e6).toBeCloseTo(450.5, 1);
  });
  it('costo por m² ≈ $1.83 M', () => expect(B.m2).toBeCloseTo(1831345.41, 1));
  it('cuota mensual ≈ $3.44 M (30 % inicial, 12.5 % E.A., 20 años)', () => expect(Cr.c).toBeCloseTo(3436435.95, 1));
  it('el AIU se calcula sobre el costo directo y el IVA sobre la utilidad', () => {
    expect(B.A).toBeCloseTo(B.cd * 0.10, 6);
    expect(B.IVA).toBeCloseTo(B.U * 0.19, 6);
    expect(B.total).toBeCloseTo(B.cd + B.dis + B.A + B.I + B.U + B.IVA, 6);
  });
  it('cambiar un precio solo mueve su capítulo', () => {
    const p = { ...M.P0, con: M.P0.con + 100000 };
    const B2 = M.budget(p, M.M0, M.IND0);
    const est = c => c.caps.find(x => x.id === 'est').tot;
    const q = M.ITEMS.find(i => i.id === 'con').q;
    expect(est(B2) - est(B)).toBeCloseTo(q * 100000 * 1.7, 4);
    expect(B2.caps.find(x => x.id === 'mam').tot).toBe(B.caps.find(x => x.id === 'mam').tot);
  });
  it('crédito con tasa 0 reparte el capital en cuotas iguales', () => {
    const c = M.credit(1000, { lote: 0, ini: 0, tasa: 0, anos: 1 });
    expect(c.c).toBeCloseTo(1000 / 12, 9);
    expect(c.int).toBeCloseTo(0, 9);
  });
  it('cada ítem dice si su precio es fuente 2026 o supuesto', () => {
    expect(M.ITEMS.every(i => i.src === 'f' || i.src === 's')).toBe(true);
  });
});
