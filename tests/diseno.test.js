// Reglas del diseño corregido: franja de escalera de 2.0 m, columna izquierda de 3.0 m y medianeras ciegas.
import { describe, it, expect } from 'vitest';
import { F, OP, ESCALERA } from '../src/data/casa.js';
import { crearModelo } from '../src/calc/modelo.js';
import { ubicaciones, espacioEn } from '../src/calc/geometria3d.js';

const M = crearModelo();
const sala = id => M.ROOMS.find(r => r.id === id);

describe('franja de escalera de 2.0 m', () => {
  it('las cajas de escalera van de x 3.0 a 5.0 en los tres pisos', () => {
    for (const id of ['esc1', 'esc2', 'esc3']) expect(sala(id)).toMatchObject({ x: 3, w: 2 });
  });
  it('escalera de 1.0 m y pasillo de 1.0 m', () => {
    expect(ESCALERA.xm - ESCALERA.x0).toBe(1);
    expect(ESCALERA.x1 - ESCALERA.xm).toBe(1);
  });
  it('garaje, estudio, gimnasio, baño principal, vestier y cocina miden 3.0 m de ancho', () => {
    for (const id of ['garaje', 'estudio', 'gym', 'banoP', 'vestier', 'cocina']) expect(sala(id)).toMatchObject({ x: 0, w: 3 });
  });
  it('la puerta de garaje mide 2.6 m y cabe en el garaje', () => {
    const g = OP.find(o => o.k === 'garage');
    expect(g.w).toBe(2.6);
    expect(g.fx).toBeGreaterThanOrEqual(0.1);
    expect(g.fx + g.w).toBeLessThanOrEqual(sala('garaje').w - 0.1);
  });
  it('ningún mueble se sale de su espacio', () => {
    for (const r of M.ROOMS) for (const [x, y, w, h] of r.fu || []) {
      expect(x, r.id).toBeGreaterThanOrEqual(r.x - 1e-9);
      expect(y, r.id).toBeGreaterThanOrEqual(r.y - 1e-9);
      expect(x + w, r.id).toBeLessThanOrEqual(r.x + r.w + 1e-9);
      expect(y + h, r.id).toBeLessThanOrEqual(r.y + r.h + 1e-9);
    }
  });
  it('en cada piso los espacios cubren el lote sin traslaparse', () => {
    for (const f of F) {
      const a = f.rooms.reduce((t, r) => t + r.w * r.h, 0);
      const hueco = f.n === 3 ? 13.5 : 0; // vacío sobre la terraza
      expect(a + hueco).toBeCloseTo(96, 9);
    }
  });
});

describe('medianeras ciegas', () => {
  it('no hay ventanas sobre x = 0 ni x = 8', () => {
    const lat = ubicaciones(OP).filter(u => u.k === 'win' && u.o === 'v' && (u.c === 0 || u.c === 8));
    expect(lat).toEqual([]);
  });
  it('baño principal y vestier llevan extractor y el presupuesto lo cobra', () => {
    expect(sala('banoP').ext).toBe(1);
    expect(sala('vestier').ext).toBe(1);
    expect(M.Q.extractores).toBe(2);
    const it2 = M.ITEMS.find(i => i.id === 'xtr');
    expect(it2).toMatchObject({ cap: 'ins', q: 2 });
  });
});

describe('baño principal', () => {
  // Espacios a cada lado de cada puerta del piso 2.
  const puertas = ubicaciones(OP).filter(u => u.f === 2 && u.k === 'door').map(u => {
    const m = (u.a + u.b) / 2, en = d => u.o === 'h' ? espacioEn(F, 2, m, u.c + d) : espacioEn(F, 2, u.c + d, m);
    return [en(-0.3)?.id, en(0.3)?.id].sort().join('|');
  });
  it('se entra desde la habitación principal', () => expect(puertas).toContain('banoP|habP'));
  it('no tiene puerta al hall', () => expect(puertas).not.toContain('banoP|hall2'));
});
