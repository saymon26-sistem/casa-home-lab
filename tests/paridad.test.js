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

describe.skipIf(!existsSync(ORIGINAL))('paridad con index.html original', () => {
  const O = cargarOriginal();
  const M = crearModelo();
  const plain = v => JSON.parse(JSON.stringify(v));

  it('mismos muros', () => expect(plain(M.WALLS)).toEqual(plain(O.WALLS)));
  it('mismas cantidades (exactas)', () => expect(plain(M.Q)).toEqual(plain(O.Q)));
  it('mismos ítems y cantidades', () => {
    const strip = its => its.map(({ cap, id, n, u, q, p0, src }) => ({ cap, id, n, u, q, p0, src }));
    expect(strip(M.ITEMS)).toEqual(strip(plain(O.ITEMS)));
  });
  it('mismo presupuesto y crédito', () => {
    const P0 = Object.fromEntries(O.ITEMS.map(i => [i.id, i.p0]));
    const M0 = Object.fromEntries(O.CAPS.map(c => [c.id, c.mo]));
    const bo = O.budget(P0, M0, O.IND0), bn = M.budget(M.P0, M.M0, M.IND0);
    expect(bn.total).toBe(bo.total);
    expect(bn.m2).toBe(bo.m2);
    expect(plain(bn.caps)).toEqual(plain(bo.caps));
    expect(M.credit(bn.total, M.FIN0)).toEqual(plain(O.credit(bo.total, O.FIN0)));
  });
  it('mismos espacios (sin contar el tipo de mueble agregado para el 3D)', () => {
    const norm = rs => rs.map(r => ({ ...r, fu: (r.fu || []).map(a => a.slice(0, 4)) }));
    expect(norm(plain(M.ROOMS))).toEqual(norm(plain(O.ROOMS)));
  });
});
