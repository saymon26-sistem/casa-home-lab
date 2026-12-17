// Fase 3: símbolos de aberturas en planta, corte A-A' y fecha del rótulo.
import { describe, it, expect } from 'vitest';
import { crearModelo } from '../src/calc/modelo.js';
import { simbolosAberturas, corteLongitudinal } from '../src/calc/planos.js';
import { ubicaciones, espacioEn } from '../src/calc/geometria3d.js';
import { FH, SLAB, CORTE_AA, ESCALERA } from '../src/data/casa.js';
import { fechaHoy } from '../src/ui/exportar.js';

const M = crearModelo();

describe('aberturas en planta', () => {
  it('cada abertura de OP aparece en la planta de su piso', () => {
    const total = [1, 2, 3].reduce((t, n) => t + simbolosAberturas(M, n).length, 0);
    expect(total).toBe(ubicaciones(M.OP).length);
  });
  it('hay ventanas, puertas y corredizas fuera de la fachada', () => {
    const todos = [1, 2, 3].flatMap(n => simbolosAberturas(M, n));
    expect(todos.filter(s => s.k === 'door')).toHaveLength(12);
    expect(todos.some(s => s.k === 'win' && s.c !== 0)).toBe(true);
    expect(todos.some(s => s.k === 'slide')).toBe(true);
  });
  it('cada puerta gira hacia un espacio cubierto y su arco queda dentro del lote', () => {
    for (const n of [1, 2, 3]) for (const s of simbolosAberturas(M, n).filter(s => s.k === 'door' || s.k === 'main')) {
      const w = s.b - s.a, v = s.c + s.lado * (s.t / 2 + w / 2), u = s.a + 0.05;
      const [x, y] = s.o === 'h' ? [u, v] : [v, u];
      const r = espacioEn(M.F, n, x, y);
      expect(r, `${s.d} piso ${n} en ${s.c}`).toBeTruthy();
      expect(r.t).not.toBe('ext');
      const fin = s.c + s.lado * (s.t / 2 + w);
      expect(fin).toBeGreaterThanOrEqual(0);
      expect(fin).toBeLessThanOrEqual(s.o === 'h' ? 12 : 8);
    }
  });
  it('la puerta principal abre hacia adentro', () => {
    const p = simbolosAberturas(M, 1).find(s => s.k === 'main');
    expect(p).toMatchObject({ o: 'h', c: 0, lado: 1 });
  });
});

describe("corte A-A'", () => {
  const C = corteLongitudinal(M);
  const losas = C.piezas.filter(p => p.tipo === 'losa');
  it('pasa por la escalera y la puerta principal', () => {
    expect(C.x).toBe(CORTE_AA.x);
    expect(C.x).toBeGreaterThan(ESCALERA.x0);
    expect(C.x).toBeLessThan(ESCALERA.xm);
    const main = M.OP.find(o => o.k === 'main');
    expect(C.x).toBeGreaterThan(main.fx);
    expect(C.x).toBeLessThan(main.fx + main.w);
  });
  it('tiene losa en cada nivel, con su espesor', () => {
    for (const n of [2, 3, 4]) {
      const z = (n - 1) * FH;
      const enNivel = losas.filter(p => Math.abs(p.z1 - (z - 0.001)) < 1e-6);
      expect(enNivel.length, `nivel ${z}`).toBeGreaterThan(0);
      for (const p of enNivel) expect(p.z1 - p.z0).toBeCloseTo(SLAB - 0.001, 6);
    }
  });
  it('las losas de los pisos 2 y 3 dejan el vacío de la escalera', () => {
    for (const z of [FH, 2 * FH]) {
      const tramo = losas.filter(p => Math.abs(p.z1 - (z - 0.001)) < 1e-6 && p.y0 < ESCALERA.y1 && p.y1 > ESCALERA.y0);
      expect(tramo).toEqual([]);
    }
  });
  it('los peldaños suben de forma continua en los dos tramos', () => {
    const p = C.piezas.filter(q => q.tipo === 'peldano').sort((a, b) => a.z1 - b.z1);
    expect(p).toHaveLength(2 * ESCALERA.peldanos);
    for (const t of [p.slice(0, ESCALERA.peldanos), p.slice(ESCALERA.peldanos)]) {
      for (let i = 1; i < t.length; i++) {
        expect(t[i].y0).toBeGreaterThan(t[i - 1].y0);
        expect(t[i].z1 - t[i - 1].z1).toBeCloseTo(FH / ESCALERA.peldanos, 6);
      }
    }
  });
  it('llega a N +9.40 (parapeto del rooftop) y cubre los 12 m de fondo en los pisos 1 y 2', () => {
    expect(C.alto).toBeCloseTo(3 * FH + 1, 6);
    for (const n of [1, 2]) {
      const e = C.espacios.filter(x => x.n === n);
      expect(e.reduce((t, x) => t + x.y1 - x.y0, 0)).toBeCloseTo(12, 9);
    }
  });
});

describe('rótulo', () => {
  it('fecha en formato dd/mm/aaaa', () => expect(fechaHoy(new Date(2026, 11, 5))).toBe('05/12/2026'));
});
