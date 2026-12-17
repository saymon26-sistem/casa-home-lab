// Compara el modelo migrado con el código original (referencia/index-original.html) (mientras ese archivo exista).
import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { crearModelo } from '../src/calc/modelo.js';

const ORIGINAL = fileURLToPath(new URL('../referencia/index-original.html', import.meta.url));

function cargarOriginal() {
  const html = readFileSync(ORIGINAL, 'utf8');
  const src = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]).find(s => s.includes('MODELO'));
  const ctx = { window: {}, Math, console };
  vm.createContext(ctx);
  vm.runInContext(src, ctx);
  return ctx.window.__casa;
}

/*
 * La geometría cambió a propósito (franja de escalera de 2.0 m, extractores), así que la paridad
 * se comprueba sobre las FÓRMULAS: nuestro código corre con los datos del original (F, OP) y
 * debe dar lo mismo que el código original. Lo único nuevo es el ítem de extractores, que con
 * los datos originales vale 0.
 */
describe.skipIf(!existsSync(ORIGINAL))('paridad de fórmulas con index.html original', () => {
  const O = cargarOriginal();
  const plain = v => JSON.parse(JSON.stringify(v));
  const M = crearModelo({ F: plain(O.F), OP: plain(O.OP) });
  const sinNuevos = ({ extractores, ...q }) => q;

  it('mismos muros', () => expect(plain(M.WALLS)).toEqual(plain(O.WALLS)));
  it('mismas cantidades (exactas)', () => {
    expect(M.Q.extractores).toBe(0);
    expect(sinNuevos(plain(M.Q))).toEqual(plain(O.Q));
  });
  it('mismos ítems y cantidades (más el de extractores en 0)', () => {
    const strip = its => its.filter(i => i.id !== 'xtr').map(({ cap, id, n, u, q, p0, src }) => ({ cap, id, n, u, q, p0, src }));
    expect(strip(M.ITEMS)).toEqual(strip(plain(O.ITEMS)));
    expect(M.ITEMS.find(i => i.id === 'xtr').q).toBe(0);
  });
  it('mismo presupuesto y crédito', () => {
    const P0 = Object.fromEntries(O.ITEMS.map(i => [i.id, i.p0]));
    const M0 = Object.fromEntries(O.CAPS.map(c => [c.id, c.mo]));
    const bo = O.budget(P0, M0, O.IND0), bn = M.budget(M.P0, M.M0, M.IND0);
    expect(bn.total).toBe(bo.total);
    expect(bn.m2).toBe(bo.m2);
    const tot = caps => caps.map(({ id, mat, m, tot }) => ({ id, mat, m, tot }));
    expect(tot(plain(bn.caps))).toEqual(tot(plain(bo.caps)));
    expect(M.credit(bn.total, M.FIN0)).toEqual(plain(O.credit(bo.total, O.FIN0)));
  });
});
